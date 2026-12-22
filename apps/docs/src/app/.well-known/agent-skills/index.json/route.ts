import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { BASE_PATH } from '@/lib/config';

export const dynamic = 'force-static';

// What `npx skills add <this site>` reads. The digest is made from the file at build time,
// the installer refuses a skill whose file doesn't match it.
export async function GET() {
  const url = '/.well-known/agent-skills/tidlly/SKILL.md';
  const file = await readFile(path.join(process.cwd(), 'public', url));
  const description = /^description: (.*)$/m.exec(file.toString('utf8'))?.[1];
  return Response.json({
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [
      {
        name: 'tidlly',
        type: 'skill-md',
        description,
        url: `${BASE_PATH}${url}`,
        digest: `sha256:${createHash('sha256').update(file).digest('hex')}`,
      },
    ],
  });
}
