const [, , inputArg, outputArg] = process.argv;

const input = inputArg ?? `${import.meta.dir}/../CHANGELOG.md`;
const output = outputArg ?? `${import.meta.dir}/../content/docs/project/changelog.mdx`;

const frontmatter = `---
title: Changelog
description: Release notes for Portcullis
---
`;

const placeholderBody = 'No releases published.\n';

function fail(message: string): never {
  console.error(`sync-changelog: ${message}`);
  process.exit(1);
}

// CommonMark inline code spans: a backtick run of length N opens a span that
// only a backtick run of exactly N closes. Spans are copied verbatim.
function escapeLine(line: string): string {
  let out = '';
  let index = 0;

  while (index < line.length) {
    const char = line[index];

    if (char === '`') {
      let openLength = 0;
      while (line[index + openLength] === '`') openLength++;

      let scan = index + openLength;
      let closedAt = -1;
      while (scan < line.length) {
        if (line[scan] === '`') {
          let runLength = 0;
          while (line[scan + runLength] === '`') runLength++;

          if (runLength === openLength) {
            closedAt = scan + runLength;
            break;
          }

          scan += runLength;
        } else {
          scan += 1;
        }
      }

      if (closedAt !== -1) {
        out += line.slice(index, closedAt);
        index = closedAt;
        continue;
      }

      out += '`'.repeat(openLength);
      index += openLength;
      continue;
    }

    if (char === '<' || char === '{') {
      out += `\\${char}`;
      index += 1;
      continue;
    }

    out += char;
    index += 1;
  }

  return out;
}

async function main() {
  if (!(await Bun.file(input).exists())) {
    await Bun.write(output, `${frontmatter}\n${placeholderBody}`);
    console.log(`sync-changelog: no input at ${input}, wrote placeholder to ${output}`);
    return;
  }

  const raw = await Bun.file(input).text();

  if (raw.trim().length === 0) {
    fail(`input ${input} is empty`);
  }

  const stripped = raw.replace(/^#[ \t].*(?:\n|$)/, '');

  let inFence = false;
  for (const line of stripped.split('\n')) {
    if (/^\s*```/.test(line)) inFence = !inFence;
  }

  if (inFence) {
    fail(`input ${input} has an unclosed code fence`);
  }

  let escaped = '';
  for (const line of stripped.split('\n')) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      escaped += `${line}\n`;
      continue;
    }

    escaped += inFence ? `${line}\n` : `${escapeLine(line)}\n`;
  }

  await Bun.write(output, `${frontmatter}\n${escaped.trim()}\n`);
  console.log(`sync-changelog: wrote ${output} from ${input}`);
}

await main();
