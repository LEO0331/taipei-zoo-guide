
import parser from '@typescript-eslint/parser';
import hooks from 'eslint-plugin-react-hooks';
export default [
 {ignores:['src/data/generatedSchemas.ts','dist/**','node_modules/**']},
 {files:['**/*.ts','**/*.tsx'],languageOptions:{parser,parserOptions:{ecmaVersion:'latest',sourceType:'module',ecmaFeatures:{jsx:true}}},plugins:{'react-hooks':hooks},rules:{'no-debugger':'error','no-var':'error','eqeqeq':'error','react-hooks/rules-of-hooks':'error','react-hooks/exhaustive-deps':'error'}}
];
