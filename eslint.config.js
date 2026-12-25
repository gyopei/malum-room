import eslintComments from "@eslint-community/eslint-plugin-eslint-comments";
import js from "@eslint/js";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import { directionRules, sourceRoots } from "./harness/direction.ts";
import { readPlaces } from "./harness/structure.ts";

const places = readPlaces();
const roots = sourceRoots(places);

const forbidGlobals = (names, message) => ({
  "no-restricted-globals": [
    "error",
    ...names.map((name) => ({ name, message })),
  ],
});

const givenValuesOnly =
  "決まりは、渡された値だけで決める。今の時刻、乱数、外から取ったものは引数で受け取る";

// 口調の全部は見分けられないので、いちばん混ざりやすい「です・ます」だけを見る
const spoken = "/です|でした|ます|ました|ません|ましょう|ください/";

export default defineConfig(
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ["*.js", "*.mjs"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: "error" },
    plugins: { "@eslint-community/eslint-comments": eslintComments },
    rules: {
      "@eslint-community/eslint-comments/require-description": [
        "error",
        { ignore: ["eslint-enable"] },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: roots.map((root) => `${root}/**`),
    extends: [directionRules(places)],
  },
  {
    files: ["**/*.tsx", "web/src/**"],
    extends: [reactHooks.configs.flat.recommended],
  },
  {
    files: ["server/src/modules/*/domain/**"],
    rules: {
      ...forbidGlobals(
        ["crypto", "fetch", "performance", "process", "Bun"],
        givenValuesOnly,
      ),
      "no-restricted-syntax": [
        "error",
        ...[
          "NewExpression[callee.name='Date'][arguments.length=0]",
          "CallExpression[callee.name='Date']",
          "MemberExpression[object.name='Date'][property.name='now']",
          "MemberExpression[object.name='Math'][property.name='random']",
        ].map((selector) => ({ selector, message: givenValuesOnly })),
      ],
    },
  },
  {
    files: ["web/src/**"],
    rules: {
      ...forbidGlobals(
        ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"],
        "通信のしかたは動かす場所ごとに違う。web/src/host で受け取った口を使う",
      ),
      "no-restricted-syntax": [
        "error",
        {
          selector: `Literal[value=${spoken}], TemplateElement[value.raw=${spoken}], JSXText[value=${spoken}]`,
          message:
            "使う人に話しかける文は、部屋の口調で変わる。web/src/host の RoomWords に足して、動かす場所から受け取る",
        },
      ],
    },
  },
  {
    files: ["e2e/**"],
    rules: {
      // Playwright の fixture は、使うものが無くても {} と書く決まりになっている
      "no-empty-pattern": ["error", { allowObjectPatternsAsParameters: true }],
    },
  },
  {
    files: ["**/*.{test,e2e}.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "MemberExpression[property.name=/^(skip|skipIf|only|if|todo|todoIf|fixme)$/]",
          message:
            "飛ばしたテストを残さない。直せないなら、理由を添えて人に聞く",
        },
      ],
    },
  },
);
