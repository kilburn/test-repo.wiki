#!/usr/bin/env node
import path from "path";
import * as fs from "fs/promises";

const HELPS_PATH = `${process.cwd()}/helps`;

const helpsMap = {
  "HelpSkill.txt": "Habilidades",
  "HelpSpell.txt": "Hechizos",
};

function capitalizeFirstLetter(string) {
  return string[0].toUpperCase() + string.slice(1).toLowerCase();
}
function toLowerCase(string) {
  return string.toLowerCase();
}

const colorMap = {
  "{w": '<span style="color:white">',
  "{W": '<span style="color:white">',
  "{r": '<span style="color:darkred">',
  "{R": '<span style="color:red">',
  "{g": '<span style="color:darkgreen">',
  "{G": '<span style="color:green">',
  "{y": '<span style="color:gold">',
  "{Y": '<span style="color:yellow">',
  "{b": '<span style="color:darkblue">',
  "{B": '<span style="color:blue">',
  "{m": '<span style="color:darkmagenta">',
  "{M": '<span style="color:magenta">',
  "{c": '<span style="color:darkcyan">',
  "{C": '<span style="color:cyan">',
  "{o": '<span style="color:darkorange">',
  "{O": '<span style="color:orange">',
  "{D": '<span style="color:gray">',
  "{x": "</span>",
  "{X": "</span>",
};

function ansiToMarkdown(text, includeTags = false) {
  let result = "";
  let openTag = false;

  for (let i = 0; i < text.length; i++) {
    if (text[i] === "{" && colorMap[text.substring(i, i + 2)]) {
      if (openTag) {
        if (includeTags) {
          result += "</span>";
        }
        openTag = false;
      }
      const colorCode = text.substring(i, i + 2);
      if (colorCode !== "{x" && colorCode !== "{X") {
        if (includeTags) {
          result += colorMap[colorCode];
        }
        openTag = true;
      }
      i++;
    } else {
      result += text[i];
    }
  }

  if (openTag && includeTags) {
    result += "</span>";
  }

  return result;
}

/**
 * Parses the contents of a help file into an array of objects
 * @param {string} contents
 * @returns {Array<{commands: string[], examples: string, doc: string}>}
 */
function parseHelpContents(contents) {
  // Remove the #HELPS string at the beginning
  contents = contents.replace(/^#HELPS[\s\r\n]*/, "");

  const sections = contents.split(/^~\s*\r?\n/m); // Split by tilde followed by newline to separate sections
  console.log("Number of sections:", sections.length);
  const result = [];

  sections.forEach((section) => {
    const lines = section.split(/\r?\n/);
    const commands = [];
    const examples = [];
    let doc = "";

    lines.forEach((line) => {
      if (line.endsWith("~")) {
        const commandMatch = line.match(/'([^']+)'|(\b(\p{L}|[0-9_])+\b)/gu);
        if (commandMatch) {
          commandMatch.forEach((command) => {
            commands.push(command.replace(/'/g, "").toUpperCase());
          });
          commands.shift();
        }
      } else if (line.startsWith("{CS{cintaxis:{w ")) {
        examples.push(line);
      } else {
        doc += line + "  \n";
      }
    });

    if (commands.length > 0) {
      result.push({
        commands,
        examples: examples.join("  \n"),
        doc: doc.trim(),
      });
    } else {
      console.log("Warn: No commands found in section:", section);
    }
  });

  return result;
}

async function parseHelpFile(helpFile) {
  const filename = path.join(HELPS_PATH, helpFile);
  const contents = await fs.readFile(filename, "utf-8");
  return parseHelpContents(contents).sort((a, b) =>
    a.commands[0].localeCompare(b.commands[0])
  );
}

/**
 *
 * @param {Array<{commands: string[], examples: string, doc: string}>} help
 * @returns {string}
 */
function formatDetails(help) {
  return `## ${help.commands.map(capitalizeFirstLetter).join(", ")}

${
  help.examples.length
    ? `\`\`\`syntax
${ansiToMarkdown(help.examples)}
\`\`\`

`
    : ``
}${ansiToMarkdown(help.doc)}`;
}

/**
 *
 * @param {Array<{commands: string[], examples: string, doc: string}>} help
 * @returns {string}
 */
function formatPage(help) {
  return '```yaml\n'
+ `tipo: ${help.tipo}\n`
+ (help.examples.length > 0 ? `sintaxis:
` + help.examples.map(e => `  - ${e}`).join("\n") : "")
+ '\n\n'
+ (help.examples.length > 0 ? `\`\`\`syntax
${ansiToMarkdown(help.examples)}
\`\`\`

` : ``)
    + ansiToMarkdown(help.doc);
}

async function main() {
  await Promise.all(
    Object.keys(helpsMap).map(async (helpFile) => {
      const helps = await parseHelpFile(helpFile);
      const indexFile = helpsMap[helpFile];
      const index = helps
        .map((help) => {
          const firstCommand = capitalizeFirstLetter(help.commands[0]);
          return `[${firstCommand}](${indexFile}#${help.commands
            .map(toLowerCase)
            .join(", ")
            .replaceAll(/[^0-9\p{L} ]/gu, "")
            .replaceAll(/\s/g, "-")})`;
        })
        .join("\n| ");
      const contents =
        `${index}\n\n` +
        helps.map((help) => formatDetails(help)).join("\n\n\n");
      await fs.writeFile(`${indexFile}.md`, contents);
    })
  );
}

await main().catch(console.error);
