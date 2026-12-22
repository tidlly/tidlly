import {
  PrismaRepository,
  PrismaTransaction,
} from '@gitroom/nestjs-libraries/database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { createHash } from 'crypto';
import { Provider, Role } from '@prisma/client';
import { AuthService } from '@gitroom/helpers/auth/auth.service';
import { UserDetailDto } from '@gitroom/nestjs-libraries/dtos/users/user.details.dto';
import { EmailNotificationsDto } from '@gitroom/nestjs-libraries/dtos/users/email-notifications.dto';
import { DeviceDto } from '@gitroom/nestjs-libraries/dtos/users/device.dto';
import { OnboardingAnswersDto } from '@gitroom/nestjs-libraries/dtos/users/onboarding.answers.dto';
import { TimezoneDto } from '@gitroom/nestjs-libraries/dtos/users/timezone.dto';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';

@Injectable()
export class UsersRepository {
  constructor(
    private _user: PrismaRepository<'user'>,
    private _transaction: PrismaTransaction,
    private _userDevice: PrismaRepository<'userDevice'>,
    private _userOnboarding: PrismaRepository<'userOnboarding'>,
    private _userOrganization: PrismaRepository<'userOrganization'>
  ) {}

  async switchUserCredentials(currentUserId: string, targetUserId: string) {
    const current = await this._user.model.user.findUnique({
      where: { id: currentUserId },
    });
    const target = await this._user.model.user.findUnique({
      where: { id: targetUserId },
    });

    if (!current || !target) {
      throw new Error('User not found');
    }

    const currentCredentials = {
      email: current.email,
      password: current.password,
      providerName: current.providerName,
      providerId: current.providerId,
      account: current.account,
      connectedAccount: current.connectedAccount,
      activated: current.activated,
    };
    const targetCredentials = {
      email: target.email,
      password: target.password,
      providerName: target.providerName,
      providerId: target.providerId,
      account: target.account,
      connectedAccount: target.connectedAccount,
      activated: target.activated,
    };

    // (email, providerName) is unique and checked per-statement, so park the
    // current user on a throwaway email first, then fill each freed slot
    await this._transaction.model.$transaction([
      this._user.model.user.update({
        where: { id: current.id },
        data: { email: `switch-${makeId(10)}-${current.email}` },
      }),
      this._user.model.user.update({
        where: { id: target.id },
        data: currentCredentials,
      }),
      this._user.model.user.update({
        where: { id: current.id },
        data: targetCredentials,
      }),
    ]);

    return {
      kept: { id: current.id, email: targetCredentials.email },
      switched: { id: target.id, email: currentCredentials.email },
    };
  }

  getImpersonateUser(name: string) {
    return this._user.model.user.findMany({
      where: {
        deletedAt: null,
        OR: [
          {
            name: {
              contains: name,
            },
          },
          {
            email: {
              contains: name,
            },
          },
          {
            id: {
              contains: name,
            },
          },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
      },
      take: 10,
    });
  }

  getUserById(id: string) {
    return this._user.model.user.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  async isAccountDeleted(id: string) {
    const user = await this._user.model.user.findUnique({
      where: { id },
      select: { deletedAt: true },
    });
    return !!user?.deletedAt;
  }

  async getUserByEmail(email: string) {
    // Postgres compares an insensitive equals with ILIKE, where "%" and "_"
    // (valid in an email) match any characters: only the address itself
    // counts
    const users = await this._user.model.user.findMany({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
        providerName: Provider.LOCAL,
        deletedAt: null,
      },
      include: {
        picture: {
          select: {
            id: true,
            path: true,
          },
        },
      },
      take: 50,
    });

    return (
      users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ||
      null
    );
  }

  // Every account with this exact address (any letter case), whatever it
  // signs in with, the first one made first (so look-alike addresses made
  // later can't push it out of the 50). One email is one account; the few
  // made before that rule (the same email once with a password and once
  // through Google) stay as they are. Only the address itself counts, as in
  // getUserByEmail.
  async getUsersByEmail(email: string) {
    const users = await this._user.model.user.findMany({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
        deletedAt: null,
      },
      include: {
        picture: {
          select: {
            id: true,
            path: true,
          },
        },
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      take: 50,
    });

    return users.filter(
      (user) => user.email.toLowerCase() === email.toLowerCase()
    );
  }

  // A password account whose email was never confirmed, opened through a
  // provider that confirmed the email. Whoever chose that password may not
  // own the address: the password goes, and so does what they could add
  // before activation (a teammate seat in another workspace, through an
  // invite link). The activation link and any session stop working and the
  // account counts as activated. One transaction: a failure changes nothing.
  // No OAuth grants to revoke (deleteTeamMember): an account that was never
  // activated never had a session to authorize an app with.
  async claimUnactivatedUser(id: string) {
    const unactivated = { providerName: Provider.LOCAL, activated: false };
    await this._transaction.model.$transaction([
      this._userOrganization.model.userOrganization.deleteMany({
        where: {
          userId: id,
          role: { not: Role.SUPERADMIN },
          user: unactivated,
        },
      }),
      this._user.model.user.updateMany({
        where: { id, ...unactivated },
        data: {
          password: '',
          inviteId: null,
          activated: true,
          sessionsValidAfter: new Date(),
        },
      }),
    ]);
  }

  // The same person signed up another way (Google, ...) with this email, after
  // the password account. An account that is newer than the provider one must
  // never reach into it, even with an activated email. Only the address
  // itself counts, as in getUserByEmail: "j_smith@" must not reach "j.smith@".
  async getOtherProviderUserByEmail(
    email: string,
    excludeUserId: string,
    createdAfter: Date
  ) {
    const users = await this._user.model.user.findMany({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
        id: { not: excludeUserId },
        providerName: { not: Provider.LOCAL },
        createdAt: { gt: createdAfter },
        activated: true,
        deletedAt: null,
        organizations: { some: { disabled: false } },
      },
      take: 50,
    });

    return (
      users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ||
      null
    );
  }

  getUserWithActiveSubscriptionByEmail(email: string, excludeUserId: string) {
    return this._user.model.user.findFirst({
      where: {
        email,
        id: { not: excludeUserId },
        deletedAt: null,
        organizations: {
          some: {
            role: Role.SUPERADMIN,
            organization: {
              subscription: { is: { deletedAt: null } },
            },
          },
        },
      },
      select: { id: true, email: true, providerName: true },
    });
  }

  activateUser(id: string) {
    return this._user.model.user.update({
      where: {
        id,
      },
      data: {
        activated: true,
        // the activation link is a sign-in token too: it stops there
        sessionsValidAfter: new Date(),
      },
      select: {
        id: true,
      },
    });
  }

  getUserByProvider(providerId: string, provider: Provider) {
    return this._user.model.user.findFirst({
      where: {
        providerId,
        providerName: provider,
        deletedAt: null,
      },
    });
  }

  async deleteAccount(userId: string) {
    const user = await this._user.model.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user || user.deletedAt) {
      return;
    }

    const hash = (value: string) =>
      createHash('md5').update(value).digest('hex');

    // Hash the identifying fields instead of removing the row, the random
    // suffix keeps [email, providerName] unique if the same email is deleted
    // more than once
    return this._user.model.user.update({
      where: {
        id: userId,
      },
      data: {
        email: `deleted_${hash(user.email.toLowerCase())}_${makeId(5)}`,
        password: null,
        name: user.name ? hash(user.name) : null,
        lastName: user.lastName ? hash(user.lastName) : null,
        providerId: user.providerId ? hash(user.providerId) : null,
        bio: null,
        ip: null,
        agent: null,
        account: null,
        pictureId: null,
        deletedAt: new Date(),
      },
    });
  }

  // Any account can have a password, also one made through Google or Apple:
  // a reset link sent to its email sets the first one
  updatePassword(id: string, password: string) {
    return this._user.model.user.update({
      where: {
        id,
      },
      data: {
        password: AuthService.hashPassword(password),
        // a new password signs out every session (and reset link) before it
        sessionsValidAfter: new Date(),
      },
      select: {
        id: true,
      },
    });
  }

  // Every Google/GitHub/Apple account with this exact address (any letter
  // case) created after the given date: the accounts a password sign-in can
  // continue into (getOtherProviderUserByEmail), without its workspace and
  // activation conditions, which may have changed since
  async getProviderUsersByEmail(email: string, createdAfter: Date) {
    const users = await this._user.model.user.findMany({
      where: {
        email: {
          equals: email,
          mode: 'insensitive',
        },
        providerName: { not: Provider.LOCAL },
        createdAt: { gt: createdAfter },
        deletedAt: null,
      },
      select: { id: true, email: true },
      take: 50,
    });

    return users.filter(
      (user) => user.email.toLowerCase() === email.toLowerCase()
    );
  }

  // Every session issued before now stops working
  endSessions(ids: string[]) {
    return this._user.model.user.updateMany({
      where: { id: { in: ids } },
      data: { sessionsValidAfter: new Date() },
    });
  }

  changeAudienceSize(userId: string, audience: number) {
    return this._user.model.user.update({
      where: {
        id: userId,
      },
      data: {
        audience,
      },
    });
  }

  async getPersonal(userId: string) {
    const user = await this._user.model.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        bio: true,
        picture: {
          select: {
            id: true,
            path: true,
          },
        },
      },
    });

    return user;
  }

  async changePersonal(userId: string, body: UserDetailDto) {
    await this._user.model.user.update({
      where: {
        id: userId,
      },
      data: {
        name: body.fullname,
        bio: body.bio,
        picture: body.picture
          ? {
              connect: {
                id: body.picture.id,
              },
            }
          : {
              disconnect: true,
            },
      },
    });
  }

  async getEmailNotifications(userId: string) {
    return this._user.model.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        sendSuccessEmails: true,
        sendFailureEmails: true,
        sendStreakEmails: true,
        sendInfoEmails: true,
      },
    });
  }

  // Only for an account whose profile was never saved: Settings requires a
  // name, so an empty name means the user never set (or removed) anything
  async fillProfile(
    userId: string,
    profile: { name?: string; pictureId?: string }
  ) {
    const user = await this._user.model.user.findUnique({
      where: { id: userId },
      select: { name: true, pictureId: true },
    });
    if (!user || user.name) {
      return;
    }

    const data = {
      ...(profile.name ? { name: profile.name } : {}),
      ...(!user.pictureId && profile.pictureId
        ? { pictureId: profile.pictureId }
        : {}),
    };
    if (!Object.keys(data).length) {
      return;
    }

    await this._user.model.user.update({
      where: { id: userId },
      data,
      select: { id: true },
    });
  }

  // Tadween: the app language, for emails (select: nothing returned)
  async setLanguage(userId: string, language: string) {
    await this._user.model.user.update({
      where: { id: userId },
      data: { language },
      select: { id: true },
    });
  }

  // The language of the account that receives an email, by its address
  async getLanguageByEmail(email: string) {
    return (
      await this._user.model.user.findFirst({
        where: {
          email: { equals: email, mode: 'insensitive' },
          deletedAt: null,
        },
        orderBy: { lastOnline: 'desc' },
        select: { language: true },
      })
    )?.language;
  }

  async updateEmailNotifications(userId: string, body: EmailNotificationsDto) {
    await this._user.model.user.update({
      where: {
        id: userId,
      },
      data: {
        sendSuccessEmails: body.sendSuccessEmails,
        sendFailureEmails: body.sendFailureEmails,
        sendStreakEmails: body.sendStreakEmails,
        sendInfoEmails: body.sendInfoEmails,
      },
    });
  }

  // Tadween: the phone the app runs on, for push. A token belongs to one
  // account at a time: signing in as someone else on that phone moves it.
  async saveDevice(userId: string, body: DeviceDto) {
    await this._userDevice.model.userDevice.upsert({
      where: { token: body.token },
      create: { userId, token: body.token, platform: body.platform },
      update: { userId, platform: body.platform },
      select: { id: true },
    });
  }

  async deleteDevice(userId: string, token: string) {
    await this._userDevice.model.userDevice.deleteMany({
      where: { userId, token },
    });
  }

  // Tadween: the "About you" onboarding answers (select: nothing returned)
  async saveOnboardingAnswers(
    userId: string,
    answers: Pick<OnboardingAnswersDto, 'source' | 'role' | 'goal'> & {
      sourceOther: string | null;
      roleOther: string | null;
      goalOther: string | null;
      company: string | null;
      website: string | null;
    }
  ) {
    await this._userOnboarding.model.userOnboarding.upsert({
      where: { userId },
      create: { userId, ...answers },
      update: answers,
      select: { id: true },
    });
  }

  async getOnboardingAnsweredAt(userId: string) {
    return (
      await this._userOnboarding.model.userOnboarding.findUnique({
        where: { userId },
        select: { createdAt: true },
      })
    )?.createdAt;
  }

  getReviewAsk(userId: string) {
    return this._user.model.user.findUnique({
      where: {
        id: userId,
        deletedAt: null,
      },
      select: {
        createdAt: true,
        reviewAskCount: true,
        reviewAskedAt: true,
        reviewClickedAt: true,
        reviewOptOutAt: true,
        reviewBannerClosedAt: true,
      },
    });
  }

  // Only one of the digests sent at the same time to a user of many
  // organizations claims the ask
  async claimReviewAsk(
    userId: string,
    lastAskedAt: Date | null,
    reviewAskCount: number
  ) {
    const { count } = await this._user.model.user.updateMany({
      where: {
        id: userId,
        reviewAskedAt: lastAskedAt,
      },
      data: {
        reviewAskedAt: new Date(),
        reviewAskCount,
      },
    });

    return count > 0;
  }

  async setReviewAsk(
    userId: string,
    field: 'reviewClickedAt' | 'reviewOptOutAt' | 'reviewBannerClosedAt'
  ) {
    await this._user.model.user.updateMany({
      where: {
        id: userId,
        [field]: null,
      },
      data: {
        [field]: new Date(),
      },
    });
  }

  async updateTimezone(userId: string, body: TimezoneDto) {
    await this._user.model.user.update({
      where: {
        id: userId,
      },
      data: {
        timezoneName: body.timezoneName || null,
      },
      select: {
        id: true,
      },
    });
  }
}
