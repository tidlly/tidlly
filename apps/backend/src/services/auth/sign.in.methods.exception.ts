// Tadween: one email is one account, whatever it signs in with. A refused
// sign-up, or a password sign-in of an account that has no password, says how
// that account signs in: the message reads on its own for clients that show
// it as sent (the mobile app), and the auth controller hands the methods to
// the web app (the sign-in-methods header) for its own copy, in the reader's
// language.
export class SignInMethodsException extends Error {
  constructor(
    message: string,
    public methods: { password: boolean; providers: string[] }
  ) {
    super(message);
  }
}
