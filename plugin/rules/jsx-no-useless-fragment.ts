import type { CreateOnceRule, ESTree, Fixer } from "@oxlint/plugins";
import type { Cases } from "../tests/types.ts";

export const jsxNoUselessFragment: CreateOnceRule = {
  meta: {
    messages: { error: "Useless fragment", suggestion: "Remove fragment" },
    type: "layout",
    hasSuggestions: true,
    fixable: "code",
    schema: [],
  },
  createOnce: (context) => {
    const report = (
      node: ESTree.JSXFragment | ESTree.JSXElement,
      nonPaddingChildren: ESTree.JSXChild[],
    ) => {
      const outsideJSX =
        node.parent.type !== "JSXElement" && node.parent.type !== "JSXFragment";
      context.report({
        messageId: "error",
        node:
          node.type === "JSXFragment"
            ? node.openingFragment
            : node.openingElement,
        suggest:
          outsideJSX && node.children.length === 0
            ? null
            : [
                {
                  messageId: "suggestion" as const,
                  fix: (fixer: Fixer) => {
                    const opener =
                      node.type === "JSXFragment"
                        ? node.openingFragment
                        : node.openingElement;
                    const closer =
                      node.type === "JSXFragment"
                        ? node.closingFragment
                        : node.closingElement;

                    if (!closer) return fixer.remove(node);

                    const child = nonPaddingChildren.at(0);
                    if (
                      outsideJSX
                      && (child?.type === "JSXExpressionContainer"
                        || child?.type === "JSXSpreadChild")
                    ) {
                      return [
                        fixer.removeRange([
                          opener.range[0],
                          child.expression.range[0],
                        ]),
                        fixer.removeRange([
                          child.expression.range[1],
                          closer.range[1],
                        ]),
                      ];
                    }

                    const childrenText = context.sourceCode
                      .getText()
                      .slice(opener.range[1], closer.range[0]);

                    return fixer.replaceText(node, trimLikeReact(childrenText));
                  },
                },
              ],
      });
    };

    const checkNode = (node: ESTree.JSXFragment | ESTree.JSXElement) => {
      const nonPaddingChildren = node.children.filter(
        (child) =>
          !(
            child.type === "JSXText"
            && isOnlyWhitespace(child.value)
            && child.value.includes("\n")
          ),
      );

      if (
        nonPaddingChildren.length < 2
        // Exclude this valid use '<Foo content={<>bar</>} />'
        // Could be replaced by string prop but plays better nice with Prettier for long lines
        && !(
          node.children.length === 1
          && node.children[0].type === "JSXText"
          && !(
            node.parent.type === "JSXElement"
            || node.parent.type === "JSXFragment"
          )
        )
      ) {
        report(node, nonPaddingChildren);
        return;
      }

      // Children of a JSX element are already a list. Unlike eslint-plugin-react, also report for components:
      // this only matters for components inspecting children (Children API, cloneElement), which is rare
      if (
        node.parent.type === "JSXElement"
        || node.parent.type === "JSXFragment"
      ) {
        report(node, nonPaddingChildren);
      }
    };

    return {
      JSXElement(node) {
        if (
          node.openingElement.name.type === "JSXIdentifier"
          && node.openingElement.name.name === "Fragment"
          && node.openingElement.attributes.length === 0
        ) {
          checkNode(node);
        }
      },
      JSXFragment: checkNode,
    };
  },
};

const isOnlyWhitespace = (text: string) => text.trim().length === 0;

const leadingSpacesRE = /^\s*/u;
const trailingSpacesRE = /\s*$/u;
const trimLikeReact = (text: string) => {
  const leadingSpaces = leadingSpacesRE.exec(text)?.[0];
  const trailingSpaces = trailingSpacesRE.exec(text)?.[0];

  const start = leadingSpaces?.includes("\n") ? leadingSpaces.length : 0;
  const end = trailingSpaces?.includes("\n")
    ? text.length - trailingSpaces.length
    : text.length;

  return text.slice(start, end);
};

export const cases: Cases = {
  valid: [
    {
      name: "Two components",
      code: "<><Foo /><Bar /></>",
    },
    {
      name: "Text + dom el",
      code: "<>foo<div /></>",
    },
    {
      name: "Space + dom el",
      code: "<> <div /></>",
    },
    {
      name: "JSXContainer + space",
      code: '<>{"moo"} </>',
    },
    {
      name: "Text child outside of JSXElement",
      code: "<Foo content={<>bar</>} />",
    },
    {
      name: "Multiple children in an expression inside a component",
      code: "<Foo>{bool && <><Bar /><Baz /></>}</Foo>",
    },
  ],
  invalid: [
    {
      name: "Dom's child",
      code: "<p>moo<>foo</></p>",
      suggestionOutput: "<p>moofoo</p>",
    },
    {
      name: "Component's child",
      code: `
<Foo>
  <Bar />
  <>
    <div />
    <div />
  </>
</Foo>`,
      suggestionOutput: `
<Foo>
  <Bar />
  <div />
    <div />
</Foo>`,
    },
    {
      name: "Fragment's child",
      code: "<><Foo /><><Bar /><Baz /></></>",
      suggestionOutput: "<><Foo /><Bar /><Baz /></>",
    },
    {
      name: "JSX child",
      code: "<><div /></>",
      errorLoc: { line: 1, column: 1, endLine: 1, endColumn: 3 },
      suggestionOutput: "<div />",
    },
    {
      name: "Fragment element",
      code: "<Fragment>\n  <div />\n</Fragment>",
      errorLoc: { line: 1, column: 1, endLine: 1, endColumn: 11 },
      suggestionOutput: "<div />",
    },
    {
      name: "whitespace tricky",
      code: `
        <section>
          git<>
            <b>hub</b>.
          </>

          git
        </section>`,
      suggestionOutput: `
        <section>
          git<b>hub</b>.

          git
        </section>`,
    },
    {
      name: "Empty fragment outside JSX",
      code: "const a = <></>",
    },
    {
      name: "Empty fragment inside JSX",
      code: "const a = <div><></></div>",
      suggestionOutput: "const a = <div></div>",
    },
    {
      name: "JSXExpressionContainer child inside JSX",
      code: "return <Foo><>{array.map(foo => <Bar key={foo.id} foo={foo} />)}</></Foo>",
      suggestionOutput:
        "return <Foo>{array.map(foo => <Bar key={foo.id} foo={foo} />)}</Foo>",
    },
    {
      name: "Expression inside JSX",
      code: `
<Foo>
  {bool && (
    <>
      {array.map((foo) => (
        <Bar key={foo.id} foo={foo} />
      ))}
    </>
  )}
</Foo>`,
      suggestionOutput: `
<Foo>
  {bool && (
    array.map((foo) => (
        <Bar key={foo.id} foo={foo} />
      ))
  )}
</Foo>`,
    },
    {
      name: "JSXExpressionContainer child outside JSX",
      code: "return <>{array.map(foo => <Bar key={foo.id} foo={foo} />)}</>",
      suggestionOutput:
        "return array.map(foo => <Bar key={foo.id} foo={foo} />)",
    },
    {
      name: "JSXSpread child outside JSX",
      code: "return <>{...elements}</>",
      suggestionOutput: "return elements",
    },
  ],
};
