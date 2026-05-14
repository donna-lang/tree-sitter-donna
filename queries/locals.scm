(function_declaration
  name: (identifier) @local.definition.function)

(external_function_declaration
  name: (identifier) @local.definition.function)

(parameter
  name: (identifier) @local.definition.parameter)

(let_statement
  pattern: (identifier) @local.definition.var)

(identifier) @local.reference
