(function (root) {
  'use strict';

  var MAX_SOURCE_LENGTH = 2000;
  var MAX_DEPTH = 128;
  var MAX_SAFE = Number.MAX_SAFE_INTEGER;
  var ENV_NAMES = ['l', 'r', 'cur', 'best', 'ans'];
  var ENV_INDEX = new Map([
    ['l', 0],
    ['r', 1],
    ['cur', 2],
    ['best', 3],
    ['ans', 4],
  ]);

  var UNSUPPORTED_WORDS = new Set([
    'while',
    'for',
    'do',
    'switch',
    'case',
    'default',
    'break',
    'continue',
    'return',
    'goto',
    'void',
    'char',
    'short',
    'long',
    'float',
    'double',
    'signed',
    'unsigned',
    'const',
    'static',
    'extern',
    'register',
    'volatile',
    'auto',
    'struct',
    'union',
    'enum',
    'typedef',
    'sizeof',
  ]);

  function makeError(line, message) {
    var error = new Error('第 ' + line + ' 行：' + message);
    error.line = line;
    return error;
  }

  function isReservedWord(name) {
    return name === 'if' || name === 'else' || name === 'int' || UNSUPPORTED_WORDS.has(name);
  }

  function describeToken(token) {
    if (!token || token.type === 'eof') return '输入结束';
    if (token.type === 'num') return '整数 ' + token.value;
    return '"' + token.value + '"';
  }

  function isDigit(ch) {
    return ch >= '0' && ch <= '9';
  }

  function isIdStart(ch) {
    return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
  }

  function isIdPart(ch) {
    return isIdStart(ch) || isDigit(ch);
  }

  function lineNumberAt(source, limit) {
    var line = 1;
    var i = 0;
    while (i < limit && i < source.length) {
      var ch = source[i];
      if (ch === '\n') {
        line += 1;
        i += 1;
      } else if (ch === '\r') {
        line += 1;
        i += 1;
        if (source[i] === '\n') i += 1;
      } else {
        i += 1;
      }
    }
    return line;
  }

  function advancePastLineBreak(source, index) {
    if (source[index] === '\r') {
      index += 1;
      if (source[index] === '\n') index += 1;
    } else if (source[index] === '\n') {
      index += 1;
    }
    return index;
  }

  function tokenize(source) {
    var tokens = [];
    var i = 0;
    var line = 1;
    var n = source.length;
    var singleChars = '{}();,:?+-*/%!=<>';

    while (i < n) {
      var ch = source[i];

      if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v') {
        if (ch === '\n' || ch === '\r') {
          line += 1;
          i = advancePastLineBreak(source, i);
        } else {
          i += 1;
        }
        continue;
      }

      if (ch === '/' && source[i + 1] === '/') {
        i += 2;
        while (i < n && source[i] !== '\n' && source[i] !== '\r') i += 1;
        continue;
      }

      if (ch === '/' && source[i + 1] === '*') {
        var commentLine = line;
        i += 2;
        var closed = false;
        while (i < n) {
          if (source[i] === '*' && source[i + 1] === '/') {
            i += 2;
            closed = true;
            break;
          }
          if (source[i] === '\n' || source[i] === '\r') {
            line += 1;
            i = advancePastLineBreak(source, i);
          } else {
            i += 1;
          }
        }
        if (!closed) throw makeError(commentLine, '不支持的语法，块注释 /* 未闭合');
        continue;
      }

      if (isDigit(ch)) {
        var numberLine = line;
        var end = i + 1;
        while (end < n && isDigit(source[end])) end += 1;
        var value = Number(source.slice(i, end));
        if (!Number.isSafeInteger(value)) {
          throw makeError(numberLine, '整数常量超出安全范围（最大 ' + MAX_SAFE + '）');
        }
        tokens.push({ type: 'num', value: value, line: numberLine });
        i = end;
        continue;
      }

      if (isIdStart(ch)) {
        var idStart = i;
        i += 1;
        while (i < n && isIdPart(source[i])) i += 1;
        tokens.push({ type: 'id', value: source.slice(idStart, i), line: line });
        continue;
      }

      var two = source.slice(i, i + 2);
      if (
        two === '++' ||
        two === '--' ||
        two === '+=' ||
        two === '-=' ||
        two === '==' ||
        two === '!=' ||
        two === '>=' ||
        two === '<=' ||
        two === '&&' ||
        two === '||'
      ) {
        tokens.push({ type: 'sym', value: two, line: line });
        i += 2;
        continue;
      }

      if (singleChars.indexOf(ch) !== -1) {
        tokens.push({ type: 'sym', value: ch, line: line });
        i += 1;
        continue;
      }

      if (ch === '[' || ch === ']') {
        throw makeError(line, '不支持的语法，本练习不支持数组或下标');
      }
      if (ch === '.') {
        throw makeError(line, '不支持的语法，本练习不支持成员访问或小数点');
      }
      if (ch === '"' || ch === "'") {
        throw makeError(line, '不支持的语法，本练习不支持字符串');
      }
      if (ch === '&' || ch === '|' || ch === '^' || ch === '~') {
        throw makeError(line, '不支持的运算符 "' + ch + '"');
      }
      if (ch === '#') {
        throw makeError(line, '不支持的语法，本练习不支持预处理指令');
      }
      throw makeError(line, '不支持的字符 ' + JSON.stringify(ch));
    }

    tokens.push({ type: 'eof', value: '<eof>', line: line });
    return tokens;
  }

  function Parser(tokens) {
    this.tokens = tokens;
    this.pos = 0;
    this.depth = 0;
    this.nextSlot = 5;
    this.scopes = [new Map()];
  }

  Parser.prototype.peek = function (offset) {
    var index = this.pos + (offset || 0);
    if (index >= this.tokens.length) index = this.tokens.length - 1;
    return this.tokens[index];
  };

  Parser.prototype.atEnd = function () {
    return this.peek().type === 'eof';
  };

  Parser.prototype.advance = function () {
    var token = this.peek();
    if (token.type !== 'eof') this.pos += 1;
    return token;
  };

  Parser.prototype.checkSym = function (value) {
    var token = this.peek();
    return token.type === 'sym' && token.value === value;
  };

  Parser.prototype.checkSymAt = function (offset, value) {
    var token = this.peek(offset);
    return token.type === 'sym' && token.value === value;
  };

  Parser.prototype.checkWord = function (value) {
    var token = this.peek();
    return token.type === 'id' && token.value === value;
  };

  Parser.prototype.expectSym = function (value, hint) {
    var token = this.peek();
    if (token.type !== 'sym' || token.value !== value) {
      var suffix = hint ? '（' + hint + '）' : '';
      this.fail(
        token.line,
        '不支持的语法，期望 "' + value + '"' + suffix + '，但遇到 ' + describeToken(token),
      );
    }
    return this.advance();
  };

  Parser.prototype.fail = function (line, message) {
    throw makeError(line, message);
  };

  Parser.prototype.enter = function (line) {
    this.depth += 1;
    if (this.depth > MAX_DEPTH) {
      this.depth -= 1;
      this.fail(line, '解析嵌套过深（最多 ' + MAX_DEPTH + ' 层）');
    }
  };

  Parser.prototype.leave = function () {
    this.depth -= 1;
  };

  Parser.prototype.parseProgram = function () {
    var body = this.parseList(true);
    return { type: 'program', body: body, line: 1 };
  };

  Parser.prototype.parseList = function (topLevel) {
    var body = [];
    while (!this.atEnd()) {
      if (this.checkSym('}')) {
        if (topLevel) this.fail(this.peek().line, '不支持的语法，多余的 "}"');
        break;
      }
      if (this.checkWord('int')) {
        body.push(this.parseDeclaration());
      } else {
        body.push(this.parseStatement());
      }
    }
    return body;
  };

  Parser.prototype.validateTempName = function (name, line) {
    if (ENV_INDEX.has(name)) {
      this.fail(line, '不支持的语法，临时变量不能使用环境变量名 "' + name + '"');
    }
    if (name === 'max') {
      this.fail(line, '不支持的语法，内置函数名 "max" 不能作为临时变量名');
    }
    if (isReservedWord(name)) {
      this.fail(line, '不支持的语法，关键字 "' + name + '" 不能作为临时变量名');
    }
    var current = this.scopes[this.scopes.length - 1];
    if (current.has(name)) {
      this.fail(line, '不支持的语法，临时变量 "' + name + '" 在同一作用域重复声明');
    }
  };

  Parser.prototype.parseDeclaration = function () {
    var intToken = this.advance();
    var nameToken = this.peek();
    if (nameToken.type !== 'id') {
      if (nameToken.type === 'sym' && nameToken.value === '(') {
        this.fail(nameToken.line, '不支持的语法，不支持函数指针或函数定义');
      }
      this.fail(nameToken.line, '不支持的语法，int 后必须是临时变量名');
    }
    this.validateTempName(nameToken.value, nameToken.line);
    this.advance();
    if (this.checkSym('(')) {
      this.fail(nameToken.line, '不支持的语法，不支持函数定义或函数指针');
    }

    var initializer = null;
    if (this.checkSym('=')) {
      this.advance();
      initializer = this.parseExpression();
    }
    this.expectSym(';', 'int 声明末尾');

    var slot = this.nextSlot;
    this.nextSlot += 1;
    this.scopes[this.scopes.length - 1].set(nameToken.value, slot);
    return {
      type: 'decl',
      name: nameToken.value,
      slot: slot,
      init: initializer,
      line: intToken.line,
    };
  };

  Parser.prototype.parseBlock = function () {
    var open = this.expectSym('{');
    this.scopes.push(new Map());
    var body;
    try {
      body = this.parseList(false);
    } finally {
      this.scopes.pop();
    }
    this.expectSym('}', '花括号未闭合');
    return { type: 'block', body: body, line: open.line };
  };

  Parser.prototype.parseStatement = function () {
    var line = this.peek().line;
    this.enter(line);
    try {
      return this.parseStatementInner();
    } finally {
      this.leave();
    }
  };

  Parser.prototype.parseStatementInner = function () {
    var token = this.peek();
    if (token.type === 'sym' && token.value === ';') {
      this.advance();
      return { type: 'empty', line: token.line };
    }
    if (token.type === 'sym' && token.value === '{') {
      return this.parseBlock();
    }
    if (token.type === 'id') {
      if (token.value === 'if') return this.parseIf();
      if (token.value === 'else') {
        this.fail(token.line, '不支持的语法，else 没有匹配的 if');
      }
      if (token.value === 'int') {
        this.fail(token.line, '不支持的语法，int 声明只能直接出现在顶层或花括号内');
      }
      if (UNSUPPORTED_WORDS.has(token.value)) {
        this.fail(token.line, '不支持的语法关键字 "' + token.value + '"（本练习只支持 if/else）');
      }
    }

    var expr = this.parseExpression();
    this.expectSym(';', '语句末尾');
    return { type: 'exprStmt', expr: expr, line: token.line };
  };

  Parser.prototype.parseIf = function () {
    var ifToken = this.advance();
    this.expectSym('(', 'if 条件');
    var cond = this.parseExpression();
    this.expectSym(')', 'if 条件');
    var thenStmt = this.parseStatement();
    var elseStmt = null;
    if (this.checkWord('else')) {
      this.advance();
      elseStmt = this.parseStatement();
    }
    return {
      type: 'if',
      cond: cond,
      thenStmt: thenStmt,
      elseStmt: elseStmt,
      line: ifToken.line,
    };
  };

  Parser.prototype.parseExpression = function () {
    var line = this.peek().line;
    this.enter(line);
    try {
      return this.parseAssignment();
    } finally {
      this.leave();
    }
  };

  Parser.prototype.parseAssignment = function () {
    var left = this.parseConditional();
    if (this.checkSym('=') || this.checkSym('+=') || this.checkSym('-=')) {
      var opToken = this.advance();
      if (left.type !== 'var') {
        this.fail(opToken.line, '不支持的语法，赋值左侧必须是变量');
      }
      this.requireWritable(left, opToken.line);
      var right = this.parseExpression();
      return {
        type: 'assign',
        op: opToken.value,
        target: left,
        value: right,
        line: opToken.line,
      };
    }
    return left;
  };

  Parser.prototype.parseConditional = function () {
    var cond = this.parseOr();
    if (this.checkSym('?')) {
      var question = this.advance();
      var thenExpr = this.parseExpression();
      this.expectSym(':', '三目运算符');
      var elseExpr = this.parseExpression();
      return {
        type: 'cond',
        cond: cond,
        thenExpr: thenExpr,
        elseExpr: elseExpr,
        line: question.line,
      };
    }
    return cond;
  };

  Parser.prototype.parseOr = function () {
    var left = this.parseAnd();
    while (this.checkSym('||')) {
      var op = this.advance();
      var right = this.parseAnd();
      left = { type: 'binary', op: op.value, left: left, right: right, line: op.line };
    }
    return left;
  };

  Parser.prototype.parseAnd = function () {
    var left = this.parseEquality();
    while (this.checkSym('&&')) {
      var op = this.advance();
      var right = this.parseEquality();
      left = { type: 'binary', op: op.value, left: left, right: right, line: op.line };
    }
    return left;
  };

  Parser.prototype.parseEquality = function () {
    var left = this.parseRelational();
    while (this.checkSym('==') || this.checkSym('!=')) {
      var op = this.advance();
      var right = this.parseRelational();
      left = { type: 'binary', op: op.value, left: left, right: right, line: op.line };
    }
    return left;
  };

  Parser.prototype.parseRelational = function () {
    var left = this.parseAdditive();
    while (this.checkSym('>=') || this.checkSym('<=') || this.checkSym('<') || this.checkSym('>')) {
      var op = this.advance();
      var right = this.parseAdditive();
      left = { type: 'binary', op: op.value, left: left, right: right, line: op.line };
    }
    return left;
  };

  Parser.prototype.parseAdditive = function () {
    var left = this.parseMultiplicative();
    while (this.checkSym('+') || this.checkSym('-')) {
      var op = this.advance();
      var right = this.parseMultiplicative();
      left = { type: 'binary', op: op.value, left: left, right: right, line: op.line };
    }
    return left;
  };

  Parser.prototype.parseMultiplicative = function () {
    var left = this.parseUnary();
    while (this.checkSym('*') || this.checkSym('/') || this.checkSym('%')) {
      var op = this.advance();
      var right = this.parseUnary();
      left = { type: 'binary', op: op.value, left: left, right: right, line: op.line };
    }
    return left;
  };

  Parser.prototype.parseUnary = function () {
    var line = this.peek().line;
    this.enter(line);
    try {
      return this.parseUnaryInner();
    } finally {
      this.leave();
    }
  };

  Parser.prototype.parseUnaryInner = function () {
    var token = this.peek();
    if (token.type === 'sym' && (token.value === '!' || token.value === '+' || token.value === '-')) {
      this.advance();
      var operand = this.parseUnary();
      return { type: 'unary', op: token.value, operand: operand, line: token.line };
    }
    if (token.type === 'sym' && (token.value === '++' || token.value === '--')) {
      this.advance();
      var target = this.parseUnary();
      this.requireUpdateTarget(target, token.line);
      return {
        type: 'update',
        op: token.value,
        prefix: true,
        target: target,
        line: token.line,
      };
    }
    return this.parsePostfix();
  };

  Parser.prototype.parsePostfix = function () {
    var expr = this.parsePrimary();
    while (this.checkSym('++') || this.checkSym('--')) {
      var op = this.advance();
      this.requireUpdateTarget(expr, op.line);
      expr = {
        type: 'update',
        op: op.value,
        prefix: false,
        target: expr,
        line: op.line,
      };
    }
    return expr;
  };

  Parser.prototype.parsePrimary = function () {
    var token = this.peek();
    if (token.type === 'num') {
      this.advance();
      return { type: 'num', value: token.value, line: token.line };
    }
    if (token.type === 'id') {
      if (token.value === 'max') {
        if (this.checkSymAt(1, '(')) return this.parseMaxCall();
        this.fail(token.line, '不支持的语法，max 必须写成 max(a, b)');
      }
      if (isReservedWord(token.value)) {
        this.fail(token.line, '不支持的语法，关键字 "' + token.value + '" 不能出现在表达式中');
      }
      if (this.checkSymAt(1, '(')) {
        this.fail(token.line, '不支持的语法，不支持函数调用 "' + token.value + '"（仅支持 max(a, b)）');
      }
      var variable = this.resolveVariable(token.value, token.line);
      this.advance();
      return variable;
    }
    if (token.type === 'sym' && token.value === '(') {
      this.advance();
      var expr = this.parseExpression();
      this.expectSym(')');
      return expr;
    }
    this.fail(token.line, '不支持的语法，这里需要整数、变量或括号表达式，但遇到 ' + describeToken(token));
  };

  Parser.prototype.parseMaxCall = function () {
    var maxToken = this.advance();
    this.expectSym('(', 'max 调用');
    if (this.checkSym(')')) {
      this.fail(this.peek().line, '不支持的语法，max 需要两个参数，格式为 max(a, b)');
    }
    var a = this.parseExpression();
    if (!this.checkSym(',')) {
      this.fail(this.peek().line, '不支持的语法，max 需要两个参数，格式为 max(a, b)');
    }
    this.advance();
    var b = this.parseExpression();
    if (!this.checkSym(')')) {
      this.fail(this.peek().line, '不支持的语法，max 只接受两个参数');
    }
    this.advance();
    return { type: 'max', a: a, b: b, line: maxToken.line };
  };

  Parser.prototype.resolveVariable = function (name, line) {
    var i;
    for (i = this.scopes.length - 1; i >= 0; i -= 1) {
      if (this.scopes[i].has(name)) {
        return {
          type: 'var',
          varKind: 'temp',
          slot: this.scopes[i].get(name),
          name: name,
          line: line,
        };
      }
    }
    if (ENV_INDEX.has(name)) {
      return {
        type: 'var',
        varKind: 'env',
        index: ENV_INDEX.get(name),
        name: name,
        line: line,
      };
    }
    this.fail(line, '未知变量 "' + name + '"');
  };

  Parser.prototype.requireWritable = function (node, line) {
    if (node.varKind === 'env' && node.index < 2) {
      this.fail(line, '变量 ' + node.name + ' 是只读的，不能赋值、自增或自减');
    }
  };

  Parser.prototype.requireUpdateTarget = function (node, line) {
    if (node.type !== 'var') {
      this.fail(line, '不支持的语法，自增/自减的目标必须是变量');
    }
    this.requireWritable(node, line);
  };

  function checkedInteger(value, line) {
    if (!Number.isSafeInteger(value)) {
      throw makeError(line, '整数运算结果超出安全范围（最大 ' + MAX_SAFE + '）');
    }
    return value === 0 ? 0 : value;
  }

  function readVariable(node, frame) {
    var value = frame[node.varKind === 'env' ? node.index : node.slot];
    if (value === undefined) {
      throw makeError(node.line, '临时变量 "' + node.name + '" 尚未初始化');
    }
    return value;
  }

  function writeVariable(node, frame, value) {
    if (node.varKind === 'env') {
      if (node.index < 2) {
        throw makeError(node.line, '变量 ' + node.name + ' 是只读的，不能写入');
      }
      frame[node.index] = value;
    } else {
      frame[node.slot] = value;
    }
  }

  function runExpr(node, frame) {
    switch (node.type) {
      case 'num':
        return node.value;

      case 'var':
        return readVariable(node, frame);

      case 'unary': {
        var operand = runExpr(node.operand, frame);
        if (node.op === '!') return operand === 0 ? 1 : 0;
        if (node.op === '+') return operand === 0 ? 0 : operand;
        if (node.op === '-') return checkedInteger(-operand, node.line);
        break;
      }

      case 'binary': {
        var left = runExpr(node.left, frame);
        if (node.op === '&&') {
          if (left === 0) return 0;
          return runExpr(node.right, frame) === 0 ? 0 : 1;
        }
        if (node.op === '||') {
          if (left !== 0) return 1;
          return runExpr(node.right, frame) === 0 ? 0 : 1;
        }
        var right = runExpr(node.right, frame);
        switch (node.op) {
          case '+':
            return checkedInteger(left + right, node.line);
          case '-':
            return checkedInteger(left - right, node.line);
          case '*':
            return checkedInteger(left * right, node.line);
          case '/':
            if (right === 0) throw makeError(node.line, '整数除零');
            return Number(BigInt(left) / BigInt(right));
          case '%':
            if (right === 0) throw makeError(node.line, '整数除零（取模运算）');
            return Number(BigInt(left) % BigInt(right));
          case '==':
            return left === right ? 1 : 0;
          case '!=':
            return left !== right ? 1 : 0;
          case '>=':
            return left >= right ? 1 : 0;
          case '<=':
            return left <= right ? 1 : 0;
          case '<':
            return left < right ? 1 : 0;
          case '>':
            return left > right ? 1 : 0;
        }
        break;
      }

      case 'cond':
        return runExpr(node.cond, frame) !== 0
          ? runExpr(node.thenExpr, frame)
          : runExpr(node.elseExpr, frame);

      case 'assign': {
        var result;
        if (node.op === '=') {
          result = runExpr(node.value, frame);
        } else {
          var oldValue = readVariable(node.target, frame);
          var rhs = runExpr(node.value, frame);
          result = checkedInteger(node.op === '+=' ? oldValue + rhs : oldValue - rhs, node.line);
        }
        writeVariable(node.target, frame, result);
        return result;
      }

      case 'update': {
        var old = readVariable(node.target, frame);
        var next = checkedInteger(node.op === '++' ? old + 1 : old - 1, node.line);
        writeVariable(node.target, frame, next);
        return node.prefix ? next : old;
      }

      case 'max': {
        var a = runExpr(node.a, frame);
        var b = runExpr(node.b, frame);
        return a >= b ? a : b;
      }
    }
    throw makeError(node.line || 1, '内部错误，无法执行未知表达式');
  }

  function execStmt(node, frame) {
    switch (node.type) {
      case 'empty':
        return;

      case 'block':
        execList(node.body, frame);
        return;

      case 'decl':
        if (node.init !== null) {
          frame[node.slot] = runExpr(node.init, frame);
        } else {
          frame[node.slot] = undefined;
        }
        return;

      case 'exprStmt':
        runExpr(node.expr, frame);
        return;

      case 'if':
        if (runExpr(node.cond, frame) !== 0) {
          execStmt(node.thenStmt, frame);
        } else if (node.elseStmt !== null) {
          execStmt(node.elseStmt, frame);
        }
        return;
    }
    throw makeError(node.line || 1, '内部错误，无法执行未知语句');
  }

  function execList(body, frame) {
    var i;
    for (i = 0; i < body.length; i += 1) {
      execStmt(body[i], frame);
    }
  }

  function prepareFrame(env, frameSize) {
    if (env === null || typeof env !== 'object') {
      throw makeError(1, 'env 必须是包含 l、r、cur、best、ans 五个整数变量的对象');
    }
    var frame = new Array(frameSize).fill(undefined);
    var i;
    for (i = 0; i < ENV_NAMES.length; i += 1) {
      var name = ENV_NAMES[i];
      var descriptor = Object.getOwnPropertyDescriptor(env, name);
      if (descriptor === undefined) {
        throw makeError(1, 'env 缺少自有变量 "' + name + '"（不读取原型属性）');
      }
      if (Object.getOwnPropertyDescriptor(descriptor, 'value') === undefined) {
        throw makeError(1, 'env.' + name + ' 必须是整数值的数据属性');
      }
      if (i >= 2 && descriptor.writable !== true) {
        throw makeError(1, 'env.' + name + ' 必须是可写变量');
      }
      var value = descriptor.value;
      if (!Number.isSafeInteger(value)) {
        throw makeError(1, 'env.' + name + ' 必须是安全范围内的整数');
      }
      frame[i] = value === 0 ? 0 : value;
    }
    return frame;
  }

  function execute(program, frameSize, env) {
    var frame = prepareFrame(env, frameSize);
    execList(program.body, frame);
    env.cur = frame[2];
    env.best = frame[3];
    env.ans = frame[4];
    return env;
  }

  function compile(source) {
    if (typeof source !== 'string') {
      throw makeError(1, '源码必须是字符串');
    }
    if (source.length > MAX_SOURCE_LENGTH) {
      var overLine = lineNumberAt(source, MAX_SOURCE_LENGTH);
      throw makeError(overLine, '源码长度为 ' + source.length + '，超过 ' + MAX_SOURCE_LENGTH + ' 字符限制');
    }

    var tokens = tokenize(source);
    var parser = new Parser(tokens);
    var program = parser.parseProgram();
    var frameSize = parser.nextSlot;

    return function run(env) {
      return execute(program, frameSize, env);
    };
  }

  var MiniC = { compile: compile };
  root.MiniC = MiniC;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MiniC;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
