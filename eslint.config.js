import tseslint from 'typescript-eslint';

export default [
    { ignores: ['resources/js/actions/**', 'resources/js/routes/**', 'resources/js/wayfinder/**'] },
    ...tseslint.configs.recommended,
];
