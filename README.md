# tree-sitter-donna

<p align="center">
  <img src="assets/donna-tree.png" alt="Donna tree" width="220">
</p>

A Tree-sitter grammar for the Donna programming language.

This parser gives editors and tools a syntax tree for Donna source files. It is built against real Donna code, including indentation-sensitive blocks, `case` expressions, custom types, FFI declarations, documentation comments, pipelines, tuples, lists, and generic types.

## Status

MVP, but already useful.

The grammar is tested against focused corpus examples and the Donna compiler source tree. It currently covers:

- imports and aliases
- module, doc, and line comments
- constants
- functions and multiline parameters
- `@external(...)` FFI declarations
- custom types and constructors
- generic types
- lists, list tails, and tuples
- `case` expressions and nested case blocks
- lambdas and pipelines
- integer and float literals
- multiline strings

Tree-sitter is not the compiler. This parser should stay forgiving enough for editing unfinished code while still giving tools a useful syntax tree.

## Development

Install dependencies:

```sh
npm install
```

Generate the parser:

```sh
npm run generate
```

Run the corpus tests:

```sh
npm test
```

Parse a Donna file:

```sh
npm run parse path/to/file.donna
```

## Repository Shape

Important files:

- `grammar.js` - Tree-sitter grammar
- `src/scanner.c` - external scanner for indentation tokens
- `queries/` - syntax highlight, locals, outline, tags, and textobject queries
- `test/corpus/` - parser corpus tests
- `tree-sitter.json` - Tree-sitter metadata

Generated or local cache directories such as `node_modules/`, `grammars/`, `bindings/`, `target/`, and `build/` are ignored.

## Editor Support

This repository is editor-neutral. Editor plugins can depend on this grammar and provide their own packaging, configuration, and release process.

## License

MIT
