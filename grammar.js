const PREC = {
  pipe: 1,
  or: 2,
  and: 3,
  equality: 4,
  comparison: 5,
  concat: 6,
  additive: 7,
  multiplicative: 8,
  unary: 9,
  call: 10,
};

module.exports = grammar({
  name: "donna",

  extras: ($) => [/[ \t\r]/, $.comment, $.module_comment, $.doc_comment],

  externals: ($) => [$._newline, $._indent, $._dedent],

  word: ($) => $.identifier,

  rules: {
    source_file: ($) => seq(repeat(choice($._newline, $._top_level)), repeat($._dedent)),

    _top_level: ($) =>
      choice(
        $.import_statement,
        $.constant_declaration,
        $.type_declaration,
        $.external_function_declaration,
        $.function_declaration,
      ),

    module_comment: (_) => token(seq("////", /.*/)),
    doc_comment: (_) => token(seq("///", /.*/)),
    comment: (_) => token(seq("//", /.*/)),

    import_statement: ($) =>
      seq(
        field("keyword", $.import_keyword),
        field("module", $.module_path),
        optional(seq(field("as", $.as_keyword), field("alias", $.identifier))),
      ),

    module_path: ($) => seq($.identifier, repeat(seq("/", $.identifier))),

    visibility: ($) => $.pub_keyword,

    constant_declaration: ($) =>
      seq(
        optional($.visibility),
        field("keyword", $.const_keyword),
        field("name", $.identifier),
        optional(seq(":", field("type", $._type))),
        "=",
        field("value", $._expression),
      ),

    type_declaration: ($) =>
      prec.right(seq(
        optional($.visibility),
        field("keyword", choice($.type_keyword, $.opaque_keyword)),
        field("name", $.type_identifier),
        optional(field("parameters", $.type_parameters)),
        ":",
        $._newline,
        $._indent,
        repeat(choice($._newline, field("constructor", $.constructor_declaration))),
        $._dedent,
      )),

    type_parameters: ($) => parens($, commaSep1Nl($, choice($.type_identifier, alias($.identifier, $.type_variable)))),

    constructor_declaration: ($) =>
      choice(
        prec.dynamic(1, prec.right(PREC.call, seq(
          field("name", $.constructor),
          "(",
          optional(commaSep1Nl($, $.constructor_field)),
          optional(","),
          ")",
        ))),
        prec.dynamic(-1, field("name", $.constructor)),
      ),

    constructor_field: ($) =>
      choice(seq(field("name", $.identifier), ":", field("type", $._constructor_type)), field("type", $._constructor_type)),

    external_function_declaration: ($) =>
      choice(
        prec.right(seq(
          field("attribute", $.external_attribute),
          repeat($._newline),
          optional($.visibility),
          field("fn", $.fn_keyword),
          field("name", $.identifier),
          field("parameters", $.parameters),
          "->",
          field("return_type", $._type),
        )),
        prec.right(seq(
          optional($.visibility),
          optional("@"),
          field("external", $.external_keyword),
          field("fn", $.fn_keyword),
          field("name", $.identifier),
          field("parameters", $.parameters),
          "->",
          field("return_type", $._type),
          optional(seq("=", field("symbol", $.string), optional(field("header", $.string)))),
        )),
      ),

    external_attribute: ($) =>
      seq("@", field("name", $.external_keyword), parens($, commaSep1Nl($, $.string))),

    function_declaration: ($) =>
      prec.right(seq(
        optional($.visibility),
        field("keyword", $.fn_keyword),
        field("name", $.identifier),
        field("parameters", $.parameters),
        optional(seq("->", field("return_type", $._type))),
        optional(field("body", $.block)),
      )),

    parameters: ($) => parens($, commaSep1Nl($, $.parameter)),

    parameter: ($) =>
      seq(
        field("name", choice($.identifier, $.discard)),
        optional(seq(":", field("type", $._type))),
      ),

    block: ($) =>
      seq(
        ":",
        $._newline,
        $._indent,
        repeat(choice($._newline, $._statement)),
        $._dedent,
      ),

    _statement: ($) =>
      choice(
        $.let_statement,
        $.echo_statement,
        $.panic_statement,
        $.todo_statement,
        $.pipe_continuation,
        $._expression,
      ),

    let_statement: ($) =>
      seq(
        field("keyword", $.let_keyword),
        field("pattern", $._pattern),
        optional(seq(":", field("type", $._type))),
        "=",
        field("value", $._expression),
      ),

    echo_statement: ($) => seq(alias("echo", $.builtin_keyword), field("value", $._expression)),
    panic_statement: ($) => seq(alias("panic", $.builtin_keyword), field("message", $._message_expression)),
    todo_statement: ($) => seq(alias("todo", $.builtin_keyword), field("message", $._message_expression)),

    pipe_continuation: ($) => seq("|>", field("value", $._expression)),

    _message_expression: ($) =>
      choice($.string, $.integer, $.float, $.boolean, $.nil, $.parenthesized_expression),

    _expression: ($) =>
      choice(
        $.pipe_expression,
        $.binary_expression,
        $.unary_expression,
        $.call_expression,
        $.field_expression,
        $.qualified_constructor,
        $.qualified_identifier,
        $.lambda_expression,
        $.case_expression,
        $.list,
        $.tuple,
        $.parenthesized_expression,
        $.identifier,
        $.discard,
        $.constructor,
        $.string,
        $.float,
        $.integer,
        $.boolean,
        $.nil,
      ),

    pipe_expression: ($) =>
      prec.left(PREC.pipe, seq(field("left", $._expression), "|>", field("right", $._expression))),

    binary_expression: ($) =>
      choice(
        binary($, PREC.or, "or"),
        binary($, PREC.or, "||"),
        binary($, PREC.and, "and"),
        binary($, PREC.and, "&&"),
        binary($, PREC.equality, "=="),
        binary($, PREC.equality, "!="),
        binary($, PREC.comparison, "<"),
        binary($, PREC.comparison, "<="),
        binary($, PREC.comparison, ">"),
        binary($, PREC.comparison, ">="),
        binary($, PREC.comparison, "<."),
        binary($, PREC.comparison, "<=."),
        binary($, PREC.comparison, ">."),
        binary($, PREC.comparison, ">=."),
        binary($, PREC.concat, "<>"),
        binary($, PREC.additive, "+"),
        binary($, PREC.additive, "-"),
        binary($, PREC.additive, "+."),
        binary($, PREC.additive, "-."),
        binary($, PREC.multiplicative, "*"),
        binary($, PREC.multiplicative, "/"),
        binary($, PREC.multiplicative, "%"),
        binary($, PREC.multiplicative, "*."),
        binary($, PREC.multiplicative, "/."),
      ),

    unary_expression: ($) => prec(PREC.unary, seq(choice("!", "-"), $._expression)),

    call_expression: ($) =>
      prec.left(PREC.call, seq(field("function", $._callable), field("arguments", $.arguments))),

    _callable: ($) =>
      prec(PREC.call, choice(
        $.identifier,
        $.constructor,
        $.qualified_constructor,
        $.qualified_identifier,
        $.field_expression,
        $.parenthesized_expression,
      )),

    field_expression: ($) =>
      prec.left(PREC.call, seq(field("target", $._expression), ".", field("field", $.identifier))),

    qualified_identifier: ($) =>
      prec(PREC.call, seq(field("module", $.identifier), ".", field("name", $.identifier))),

    qualified_constructor: ($) =>
      prec(PREC.call, seq(field("module", $.identifier), ".", field("name", $.constructor))),

    arguments: ($) => parens($, commaSep1Nl($, $.argument)),

    argument: ($) =>
      choice(
        seq(optional(seq(field("label", $.identifier), ":")), field("value", $._expression)),
        seq(field("label", $.identifier), ":"),
      ),

    lambda_expression: ($) =>
      prec.right(seq(
        field("keyword", $.fn_keyword),
        field("parameters", $.parameters),
        "->",
        field("body", $._expression),
      )),

    case_expression: ($) =>
      prec.right(seq(
        field("keyword", $.case_keyword),
        field("subject", $._expression),
        ":",
        $._newline,
        $._indent,
        repeat(choice($._newline, field("arm", $._case_arm))),
        $._dedent,
      )),

    _case_arm: ($) => choice($.case_arm_block, $.case_arm),

    case_arm: ($) =>
      prec.right(seq(
        field("pattern", $._case_pattern),
        optional(seq(field("if", $.if_keyword), $._expression)),
        "->",
        field("value", choice($.echo_statement, $.panic_statement, $.todo_statement, $._expression)),
      )),

    case_arm_block: ($) =>
      seq(
        field("pattern", $._case_pattern),
        optional(seq(field("if", $.if_keyword), $._expression)),
        "->",
        $._newline,
        $._indent,
        repeat(choice($._newline, $._statement)),
        $._dedent,
      ),

    _case_value: ($) =>
      prec(PREC.call, choice(
        $.pipe_expression,
        $.binary_expression,
        $.unary_expression,
        $.call_expression,
        $.field_expression,
        $.qualified_constructor,
        $.qualified_identifier,
        $.lambda_expression,
        $.case_expression,
        $.list,
        $.tuple,
        $.parenthesized_expression,
        $.string,
        $.float,
        $.integer,
        $.boolean,
        $.nil,
        $.identifier,
        $.discard,
        $.constructor,
      )),

    _case_pattern: ($) =>
      choice(
        $.list_pattern,
        $.tuple_pattern,
        $.qualified_constructor_pattern,
        $.constructor_pattern,
        $.identifier,
        $.discard,
        $.string,
        $.float,
        $.integer,
        $.negative_integer,
        $.boolean,
        $.nil,
      ),

    list: ($) =>
      brackets($, choice(
        seq(
          commaSep1NlNoTrailing($, $._expression),
          optional(seq(repeat($._newline), ",", repeat($._newline), "..", field("tail", $._expression))),
          optional(seq(repeat($._newline), ",")),
        ),
        seq("..", field("tail", $._expression)),
      )),
    tuple: ($) => seq("#", parens($, commaSep1Nl($, $._expression))),
    parenthesized_expression: ($) => seq("(", $._expression, ")"),

    _pattern: ($) =>
      choice(
        $.list_pattern,
        $.tuple_pattern,
        $.qualified_constructor_pattern,
        $.constructor_pattern,
        $.identifier,
        $.discard,
        $.string,
        $.float,
        $.integer,
        $.boolean,
        $.nil,
      ),

    list_pattern: ($) =>
      brackets($, choice(
        seq(
          commaSep1NlNoTrailing($, $._pattern),
          optional(seq(repeat($._newline), ",", repeat($._newline), "..", field("tail", $._pattern))),
          optional(seq(repeat($._newline), ",")),
        ),
        seq("..", field("tail", $._pattern)),
      )),
    tuple_pattern: ($) => seq("#", parens($, commaSep1Nl($, $._pattern))),
    qualified_constructor_pattern: ($) =>
      choice(
        prec.dynamic(1, prec.right(PREC.call, seq($.identifier, ".", $.constructor, parens($, commaSep1Nl($, $._pattern))))),
        prec.dynamic(-1, seq($.identifier, ".", $.constructor)),
      ),
    constructor_pattern: ($) =>
      choice(
        prec.dynamic(1, prec.right(PREC.call, seq($.constructor, parens($, commaSep1Nl($, $._pattern))))),
        prec.dynamic(-1, $.constructor),
      ),

    _type: ($) =>
      choice(
        $.qualified_generic_type,
        $.qualified_type,
        $.generic_type,
        $.tuple_type,
        $.function_type,
        alias($.identifier, $.type_variable),
        $.type_identifier,
      ),

    qualified_type: ($) => seq($.identifier, ".", $.type_identifier),
    generic_type: ($) => seq($.type_identifier, parens($, commaSep1Nl($, $._type))),
    qualified_generic_type: ($) =>
      seq($.identifier, ".", $.type_identifier, parens($, commaSep1Nl($, $._type))),
    tuple_type: ($) => seq("#", parens($, commaSep1Nl($, $._type))),
    function_type: ($) =>
      prec.right(PREC.call, seq("fn", parens($, commaSep1Nl($, $._type)), "->", $._type)),

    _constructor_type: ($) =>
      choice(
        $.qualified_generic_type,
        $.qualified_type,
        $.generic_type,
        $.tuple_type,
        $.function_type,
        alias($.identifier, $.type_variable),
        $.type_identifier,
      ),

    string: (_) =>
      token(seq('"', repeat(choice(/[^"\\]+/, /\\([nrt"\\]|x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|u\{[0-9a-fA-F]+\})/)), '"')),

    float: (_) => token(/[0-9][0-9_]*\.[0-9][0-9_]*([eE][+-]?[0-9][0-9_]*)?/),
    integer: (_) => token(/0[bB][01_]+|0[oO][0-7_]+|0[xX][0-9a-fA-F_]+|[0-9][0-9_]*/),
    negative_integer: ($) => seq("-", $.integer),
    boolean: (_) => choice("True", "False"),
    nil: (_) => "Nil",

    identifier: (_) => /[a-z][a-zA-Z0-9_]*/,
    type_identifier: (_) => /[A-Z][a-zA-Z0-9_]*/,
    constructor: (_) => /[A-Z][a-zA-Z0-9_]*/,
    discard: (_) => /_[a-zA-Z0-9_]*/,

    import_keyword: (_) => "import",
    as_keyword: (_) => "as",
    pub_keyword: (_) => "pub",
    const_keyword: (_) => "const",
    type_keyword: (_) => "type",
    opaque_keyword: (_) => "opaque",
    external_keyword: (_) => "external",
    fn_keyword: (_) => "fn",
    let_keyword: (_) => "let",
    case_keyword: (_) => "case",
    if_keyword: (_) => "if",

  },
});

function commaSep1(rule) {
  return seq(rule, repeat(seq(",", rule)));
}

function commaSep1Nl($, rule) {
  return seq(
    rule,
    repeat(seq(repeat($._newline), ",", repeat($._newline), rule)),
    optional(seq(repeat($._newline), ",")),
  );
}

function commaSep1NlNoTrailing($, rule) {
  return seq(rule, repeat(seq(repeat($._newline), ",", repeat($._newline), rule)));
}

function parens($, content) {
  return choice(
    seq("(", repeat($._newline), ")"),
    seq("(", repeat($._newline), content, repeat($._newline), ")"),
  );
}

function brackets($, content) {
  return choice(
    seq("[", repeat($._newline), "]"),
    seq("[", repeat($._newline), content, repeat($._newline), "]"),
  );
}

function binary($, precedence, operator) {
  return prec.left(precedence, seq(field("left", $._expression), operator, field("right", $._expression)));
}
