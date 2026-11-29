const input = `${import.meta.dir}/../../CHANGELOG.md`;
const output = `${import.meta.dir}/../content/docs/changelog.mdx`;

const frontmatter = `---
title: Changelog
description: Release notes for Portcullis
---

`;

const codeOrUnsafe =
    /^ {0,3}(`{3,}|~{3,})[^\n]*\n[\s\S]*?^ {0,3}\1[`~]*[ \t]*$|(?<!`)(`+)(?!`)[^\n]*?(?<!`)\2(?!`)|[<{]/gm;

function escapeMdx(markdown: string): string {
  return markdown.replace(codeOrUnsafe, (match) => (match === '<' || match === '{' ? `\\${match}` : match));
}

const file = Bun.file(input);
const source = (await file.exists()) ? (await file.text()).trim() : '';
const body = source ? escapeMdx(source.replace(/^# .*\n+/, '')) : 'No releases published.';

await Bun.write(output, `${frontmatter}${body.trim()}\n`);
console.log(`sync-changelog: wrote ${output}${source ? '' : ' (placeholder, no changelog yet)'}`);