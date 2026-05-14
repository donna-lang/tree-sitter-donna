#include "tree_sitter/parser.h"
#include <stdbool.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

enum TokenType {
  NEWLINE,
  INDENT,
  DEDENT,
};

typedef struct {
  uint32_t indents[256];
  uint32_t depth;
  uint32_t pending_dedents;
  bool at_line_start;
} Scanner;

void *tree_sitter_donna_external_scanner_create(void) {
  Scanner *scanner = calloc(1, sizeof(Scanner));
  scanner->indents[0] = 0;
  scanner->depth = 1;
  scanner->pending_dedents = 0;
  scanner->at_line_start = true;
  return scanner;
}

void tree_sitter_donna_external_scanner_destroy(void *payload) {
  free(payload);
}

void tree_sitter_donna_external_scanner_reset(void *payload) {
  Scanner *scanner = payload;
  scanner->indents[0] = 0;
  scanner->depth = 1;
  scanner->pending_dedents = 0;
  scanner->at_line_start = true;
}

unsigned tree_sitter_donna_external_scanner_serialize(void *payload, char *buffer) {
  Scanner *scanner = payload;
  unsigned size = 0;

  memcpy(&buffer[size], &scanner->depth, sizeof(scanner->depth));
  size += sizeof(scanner->depth);

  memcpy(&buffer[size], &scanner->pending_dedents, sizeof(scanner->pending_dedents));
  size += sizeof(scanner->pending_dedents);

  buffer[size++] = scanner->at_line_start ? 1 : 0;

  memcpy(&buffer[size], scanner->indents, sizeof(uint32_t) * scanner->depth);
  size += sizeof(uint32_t) * scanner->depth;

  return size;
}

void tree_sitter_donna_external_scanner_deserialize(void *payload, const char *buffer, unsigned length) {
  Scanner *scanner = payload;
  unsigned size = 0;

  if (length == 0) {
    tree_sitter_donna_external_scanner_reset(payload);
    return;
  }

  memcpy(&scanner->depth, &buffer[size], sizeof(scanner->depth));
  size += sizeof(scanner->depth);

  memcpy(&scanner->pending_dedents, &buffer[size], sizeof(scanner->pending_dedents));
  size += sizeof(scanner->pending_dedents);

  scanner->at_line_start = buffer[size++] == 1;

  if (scanner->depth == 0 || scanner->depth > 256) {
    tree_sitter_donna_external_scanner_reset(payload);
    return;
  }

  if (size + sizeof(uint32_t) * scanner->depth > length) {
    tree_sitter_donna_external_scanner_reset(payload);
    return;
  }

  memcpy(scanner->indents, &buffer[size], sizeof(uint32_t) * scanner->depth);
}

static void skip_inline_space(TSLexer *lexer, uint32_t *indent) {
  while (lexer->lookahead == ' ' || lexer->lookahead == '\t' || lexer->lookahead == '\r') {
    if (lexer->lookahead == '\t') {
      *indent += 2;
    } else if (lexer->lookahead == ' ') {
      *indent += 1;
    }
    lexer->advance(lexer, true);
  }
}

bool tree_sitter_donna_external_scanner_scan(void *payload, TSLexer *lexer, const bool *valid_symbols) {
  Scanner *scanner = payload;

  if (scanner->pending_dedents > 0 && valid_symbols[DEDENT]) {
    scanner->pending_dedents -= 1;
    lexer->result_symbol = DEDENT;
    return true;
  }

  if (lexer->eof(lexer)) {
    if (scanner->depth > 1 && valid_symbols[DEDENT]) {
      scanner->depth -= 1;
      lexer->result_symbol = DEDENT;
      return true;
    }
    return false;
  }

  if (valid_symbols[NEWLINE] && lexer->lookahead == '\n') {
    lexer->advance(lexer, false);
    scanner->at_line_start = true;
    lexer->result_symbol = NEWLINE;
    return true;
  }

  if (scanner->at_line_start && (valid_symbols[INDENT] || valid_symbols[DEDENT])) {
    if (lexer->get_column(lexer) > 0) {
      return false;
    }

    uint32_t indent = 0;
    skip_inline_space(lexer, &indent);

    if (lexer->lookahead == '\n') {
      return false;
    }

    uint32_t current = scanner->indents[scanner->depth - 1];

    if (indent > current && valid_symbols[INDENT]) {
      if (scanner->depth < 256) {
        scanner->indents[scanner->depth++] = indent;
      }
      scanner->at_line_start = false;
      lexer->result_symbol = INDENT;
      return true;
    }

    if (indent < current && valid_symbols[DEDENT]) {
      while (scanner->depth > 1 && indent < scanner->indents[scanner->depth - 1]) {
        scanner->depth -= 1;
        scanner->pending_dedents += 1;
      }

      if (scanner->pending_dedents > 0) {
        scanner->pending_dedents -= 1;
        scanner->at_line_start = false;
        lexer->result_symbol = DEDENT;
        return true;
      }
    }

    scanner->at_line_start = false;
  }

  return false;
}
