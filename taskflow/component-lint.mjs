// Component modules own rendering. Hooks, utilities and shared values live in .ts files.
function componentModule(context) {
  function checkName(node) {
    if (!node || !/^[A-Z]/.test(node.name)) {
      context.report({
        node: node ?? context.sourceCode.ast,
        message:
          "Move module helpers and constants to a separate .ts file. Use PascalCase for components.",
      })
    }
  }

  return {
    Program(program) {
      for (const statement of program.body) {
        const node = statement.declaration ?? statement
        if (node.type === "FunctionDeclaration") checkName(node.id)
        if (node.type === "VariableDeclaration") {
          for (const item of node.declarations) {
            const init = item.init
            if (
              init?.type === "ArrowFunctionExpression" ||
              init?.type === "FunctionExpression" ||
              (init?.type === "CallExpression" &&
                ["memo", "forwardRef"].includes(
                  init.callee.name ?? init.callee.property?.name,
                ))
            ) {
              checkName(item.id)
            } else {
              context.report({
                node: item,
                message: "Move module constants to a separate .ts file.",
              })
            }
          }
        }
        if (node.type === "ClassDeclaration") {
          context.report({
            node,
            message: "Move helper classes to a separate .ts file.",
          })
        }
      }
    },
    "TSTypeAliasDeclaration, TSInterfaceDeclaration, TSEnumDeclaration, TSTypeLiteral"(
      node,
    ) {
      if (
        node.type === "TSTypeLiteral" &&
        node.parent.type === "TSTypeAliasDeclaration"
      )
        return
      context.report({
        node,
        message:
          "Define component types in a separate .ts file and import them.",
      })
    },
  }
}

function noSpinner(context) {
  function check(node) {
    if (/\banimate-spin\b/.test(node.value?.raw ?? node.value)) {
      context.report({
        node,
        message:
          "Use a skeleton for pending content and keep refresh controls stable.",
      })
    }
  }
  return { Literal: check, TemplateElement: check }
}

export default {
  meta: { name: "taskflow" },
  rules: {
    "component-module": { create: componentModule },
    "no-spinner": { create: noSpinner },
  },
}
