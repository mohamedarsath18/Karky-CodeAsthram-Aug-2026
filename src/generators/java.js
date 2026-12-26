import * as Blockly from 'blockly';
import { JavascriptGenerator } from 'blockly/javascript';
import { analyzeWorkspaceForJava } from './java/typeInference.js';

// Ensure Blockly is available globally
if (!globalThis.Blockly) {
    globalThis.Blockly = Blockly;
}

// Create Java generator (extending JavaScript generator as base)
class JavaGenerator extends JavascriptGenerator {
    constructor() {
        super('Java');

        // Initialize the name database
        this.nameDB_ = new Blockly.Names(this.RESERVED_WORDS_);

        // Java-specific configuration
        this.INDENT = '    '; // 4 spaces for Java convention
        this.STATEMENT_PREFIX = null;
        this.STATEMENT_SUFFIX = null;
        this.INFINITE_LOOP_TRAP = null;

        // Import tracking for Java
        this.imports_ = new Set();
        this.classImports_ = new Set();

        // Reserved words in Java
        this.RESERVED_WORDS_ = 'abstract,assert,boolean,break,byte,case,catch,char,class,const,continue,default,do,double,else,enum,extends,final,finally,float,for,goto,if,implements,import,instanceof,int,interface,long,native,new,package,private,protected,public,return,short,static,strictfp,super,switch,synchronized,this,throw,throws,transient,try,void,volatile,while,true,false,null';
    }

    /**
     * Quote a string for Java (always double quotes)
     */
    quote_(string) {
        if (!string) return '""';
        const escaped = string.replace(/\\/g, '\\\\')
                              .replace(/\n/g, '\\n')
                              .replace(/"/g, '\\"');
        return `"${escaped}"`;
    }

    /**
     * Add an import statement for Java
     * @param {string} packageName - e.g., "java.util.ArrayList"
     */
    addImport(packageName) {
        if (packageName && packageName.trim()) {
            this.imports_.add(packageName.trim());
        }
    }

    /**
     * Add a static import for Java
     * @param {string} importStatement - e.g., "java.util.Arrays.*"
     */
    addStaticImport(importStatement) {
        if (importStatement && importStatement.trim()) {
            this.classImports_.add(`static ${importStatement.trim()}`);
        }
    }

    /**
     * Wrap code in a Java main class
     * @param {string} code - Generated code
     * @param {string} className - Optional class name (default: Main)
     */
    wrapInMainClass(code, className = 'Main') {
        const imports = this.getImports();

        const lines = code.split('\n');
        const mainStatements = [];
        const staticMethods = [];
        const outerClasses = [];

        let currentSection = 'main'; // 'main', 'staticMethod', 'outerClass'
        let braceDepth = 0;
        let currentBuffer = [];

        const methodHeaderRegex = /^(?:public|private|protected|static|\s)*(?:[\w<>\[\]]+\s+)+[a-zA-Z_]\w*\s*\([^)]*\)\s*\{/;

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            const trimmed = line.trim();

            if (currentSection === 'main') {
                if (methodHeaderRegex.test(trimmed) && !trimmed.includes('main(String[] args)')) {
                    currentSection = 'staticMethod';
                    currentBuffer = [line];
                    braceDepth = (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
                    continue;
                } else if ((trimmed.startsWith('class ') || trimmed.startsWith('public class ')) && trimmed.endsWith('{')) {
                    currentSection = 'outerClass';
                    currentBuffer = [line];
                    braceDepth = (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
                    continue;
                } else {
                    if (trimmed) mainStatements.push(line);
                }
            } else if (currentSection === 'staticMethod') {
                currentBuffer.push(line);
                braceDepth += (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
                if (braceDepth <= 0) {
                    staticMethods.push(currentBuffer.join('\n'));
                    currentSection = 'main';
                    currentBuffer = [];
                    braceDepth = 0;
                }
            } else if (currentSection === 'outerClass') {
                currentBuffer.push(line);
                braceDepth += (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
                if (braceDepth <= 0) {
                    outerClasses.push(currentBuffer.join('\n'));
                    currentSection = 'main';
                    currentBuffer = [];
                    braceDepth = 0;
                }
            }
        }

        // Catch any remaining buffer
        if (currentBuffer.length > 0) {
            if (currentSection === 'staticMethod') staticMethods.push(currentBuffer.join('\n'));
            else if (currentSection === 'outerClass') outerClasses.push(currentBuffer.join('\n'));
            else mainStatements.push(...currentBuffer);
        }

        // Extract any nested class definitions out of staticMethods into outerClasses
        const cleanedStaticMethods = [];
        for (const mCode of staticMethods) {
            const lines = mCode.split('\n');
            const newMLines = [];
            let inClass = false;
            let classBuf = [];
            let cDepth = 0;

            for (const l of lines) {
                const tr = l.trim();
                if (!inClass && (tr.startsWith('class ') || tr.startsWith('public class ')) && tr.endsWith('{')) {
                    inClass = true;
                    classBuf = [l];
                    cDepth = (tr.match(/\{/g) || []).length - (tr.match(/\}/g) || []).length;
                } else if (inClass) {
                    classBuf.push(l);
                    cDepth += (tr.match(/\{/g) || []).length - (tr.match(/\}/g) || []).length;
                    if (cDepth <= 0) {
                        outerClasses.push(classBuf.join('\n'));
                        inClass = false;
                        classBuf = [];
                    }
                } else {
                    newMLines.push(l);
                }
            }
            if (classBuf.length > 0) {
                outerClasses.push(classBuf.join('\n'));
            }
            const cleanM = newMLines.join('\n');
            if (cleanM.trim()) {
                cleanedStaticMethods.push(cleanM);
            }
        }

        // Deduplicate outer classes by class name and merge members/constructors
        const classMap = new Map();

        for (const cCode of outerClasses) {
            const cleanC = cCode.replace(/^public\s+class\s+([a-zA-Z_]\w*)/, 'class $1');
            const match = cleanC.match(/class\s+([a-zA-Z_]\w*)(?:\s+extends\s+([a-zA-Z_]\w*))?(?:\s+implements\s+[^{]+)?\s*\{([\s\S]*)\}/);
            if (!match) continue;
            const cName = match[1];
            const superClause = match[2] ? ` extends ${match[2]}` : '';
            const cBody = match[3];

            const lines = cBody.split('\n');
            const memberDeclarations = [];
            const bareStatements = [];
            let innerBraceDepth = 0;

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed) continue;
                if (innerBraceDepth > 0) {
                    memberDeclarations.push(line);
                } else if (
                    /^(?:public|private|protected|static|final|abstract|\s)*(?:class|interface|enum|[\w<>\[\]]+\s+[a-zA-Z_]\w*\s*[\(=;])/.test(trimmed) ||
                    trimmed.startsWith('}') ||
                    trimmed.startsWith('{')
                ) {
                    memberDeclarations.push(line);
                } else {
                    bareStatements.push(line);
                }
                innerBraceDepth += (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
                if (innerBraceDepth < 0) innerBraceDepth = 0;
            }

            if (!classMap.has(cName)) {
                classMap.set(cName, { superClause, memberDeclarations, bareStatements });
            } else {
                const existing = classMap.get(cName);
                if (!existing.superClause && superClause) existing.superClause = superClause;
                existing.memberDeclarations.push(...memberDeclarations);
                existing.bareStatements.push(...bareStatements);
            }
        }

        const cleanClasses = [];
        for (const [cName, data] of classMap.entries()) {
            const memberSet = new Map();
            let memberDepth = 0;
            let curMemberBuf = [];
            let curMemberKey = '';
            for (const mem of data.memberDeclarations) {
                const trimmed = mem.trim();
                if (!trimmed) continue;
                if (memberDepth === 0) {
                    curMemberBuf = [mem];
                    curMemberKey = trimmed;
                } else {
                    curMemberBuf.push(mem);
                }
                memberDepth += (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
                if (memberDepth <= 0) {
                    memberDepth = 0;
                    const fullMember = curMemberBuf.join('\n');
                    const matchCtor = curMemberKey.match(/^(?:public|private|protected|\s)*(\w+)\s*\(([^)]*)\)\s*\{/);
                    if (matchCtor && matchCtor[1] === cName) {
                        const innerBody = fullMember.replace(/^[^{]*\{/, '').replace(/\}[^}]*$/, '').trim();
                        const hasBody = innerBody.length > 0;
                        const ctorKey = `ctor_${cName}_${matchCtor[2].trim()}`;
                        if (!memberSet.has(ctorKey) || hasBody) {
                            memberSet.set(ctorKey, { code: fullMember, hasBody });
                        }
                    } else {
                        memberSet.set(fullMember.trim(), { code: fullMember, hasBody: true });
                    }
                    curMemberBuf = [];
                    curMemberKey = '';
                }
            }
            if (curMemberBuf.length > 0) {
                const fullMember = curMemberBuf.join('\n');
                memberSet.set(fullMember.trim(), { code: fullMember, hasBody: true });
            }

            let bodyCode = Array.from(memberSet.values()).map(v => v.code).join('\n') + '\n';
            if (data.bareStatements.length > 0 && !Array.from(memberSet.keys()).some(k => k.startsWith(`ctor_${cName}_`))) {
                const stmtCode = data.bareStatements.join('\n');
                bodyCode += `    public ${cName}() {\n${this.prefixLines(stmtCode, '        ')}\n    }\n`;
            }

            cleanClasses.push(`class ${cName}${data.superClause || ''} {\n${bodyCode}}`);
        }

        // Deduplicate static methods by method name, discarding stubs that match class names
        const methodMap = new Map();
        for (const mCode of cleanedStaticMethods) {
            const mMatch = mCode.match(/(?:public|private|protected|static|\s)*(?:[\w<>\[\]]+\s+)+([a-zA-Z_]\w*)\s*\([^)]*\)\s*\{/);
            if (!mMatch) continue;
            const mName = mMatch[1];

            // If a method name matches an outer class name, or is an empty stub, ignore it
            if (classMap.has(mName)) continue;

            const bodyContent = mCode.replace(/^[^{]*\{/, '').replace(/\}[^}]*$/, '').trim();
            const hasBody = bodyContent.length > 0 && bodyContent !== 'return null;';
            const isDefaultObjectReturn = mCode.includes('public static Object ' + mName);

            if (!hasBody && isDefaultObjectReturn) continue;

            if (!methodMap.has(mName)) {
                methodMap.set(mName, { code: mCode, hasBody, isDefaultObjectReturn });
            } else {
                const existing = methodMap.get(mName);
                if (hasBody && !existing.hasBody) {
                    methodMap.set(mName, { code: mCode, hasBody, isDefaultObjectReturn });
                } else if (!isDefaultObjectReturn && existing.isDefaultObjectReturn) {
                    methodMap.set(mName, { code: mCode, hasBody, isDefaultObjectReturn });
                }
            }
        }

        const mainCode = this.normalizeBraceIndentation(mainStatements.join('\n')).trim();
        const methodsCode = this.normalizeBraceIndentation(Array.from(methodMap.values()).map(v => v.code).join('\n\n')).trim();
        const classesCode = this.normalizeBraceIndentation(cleanClasses.join('\n\n')).trim();

        const sharedFieldsLines = [];
        for (const sName of this.sharedJavaVars_ || []) {
            const sType = this.javaTypeInfo_?.varTypes?.get(sName) || 'Object';
            const defVal = this.javaTypeInfo_?.defaultForType?.(sType) ?? 'null';
            if (sType.startsWith('ArrayList')) this.addImport('java.util.ArrayList');
            if (sType.startsWith('HashMap')) this.addImport('java.util.HashMap');
            sharedFieldsLines.push(`    private static ${sType} ${sName} = ${defVal};`);
        }

        const hoistedMainLines = [];
        for (const hName of this.branchHoistedJavaVars_ || []) {
            if (this.sharedJavaVars_?.has(hName)) continue;
            const hType = this.javaTypeInfo_?.varTypes?.get(hName) || 'Object';
            const defVal = this.javaTypeInfo_?.defaultForType?.(hType) ?? 'null';
            if (hType.startsWith('ArrayList')) this.addImport('java.util.ArrayList');
            if (hType.startsWith('HashMap')) this.addImport('java.util.HashMap');
            hoistedMainLines.push(`${hType} ${hName} = ${defVal};`);
        }
        const combinedMainCode = [...hoistedMainLines, mainCode].filter(Boolean).join('\n');

        let mainClassCode = `public class ${className} {\n`;

        if (sharedFieldsLines.length > 0) {
            mainClassCode += `${sharedFieldsLines.join('\n')}\n\n`;
        }

        if (methodsCode) {
            mainClassCode += `${this.prefixLines(methodsCode, '    ')}\n\n`;
        }

        mainClassCode += `    public static void main(String[] args) {\n`;
        if (combinedMainCode) {
            mainClassCode += `${this.prefixLines(combinedMainCode, '        ')}\n`;
        }
        mainClassCode += `    }\n`;
        mainClassCode += `}\n`;

        let finalClassCode = '';
        if (classesCode) {
            finalClassCode += `${classesCode}\n\n`;
        }
        finalClassCode += mainClassCode;

        if (imports) {
            return `${imports}\n\n${finalClassCode}`;
        }
        return finalClassCode;
    }

    /**
     * Get formatted import statements
     */
    getImports() {
        const sortedImports = Array.from(this.imports_).sort();
        const sortedStatic = Array.from(this.classImports_).sort();

        const allImports = [
            ...sortedImports.map(imp => `import ${imp};`),
            ...sortedStatic.map(imp => `import ${imp};`)
        ];

        return allImports.length > 0 ? allImports.join('\n') : '';
    }

    /**
     * Override init to prevent JavascriptGenerator from injecting untyped 'var x;' definitions
     */
    init(workspace) {
        super.init(workspace);
        this.definitions_ = Object.create(null);
        this.javaTypeInfo_ = analyzeWorkspaceForJava(workspace, this);
        this.sharedJavaVars_ = new Set(this.javaTypeInfo_?.sharedVars || []);
        this.branchHoistedJavaVars_ = new Set(this.javaTypeInfo_?.branchHoistedVars || []);
        const rootScope = new Set([...this.sharedJavaVars_, ...this.branchHoistedJavaVars_]);
        this.javaScopeStack_ = [rootScope];
        this.declaredJavaVars_ = rootScope;
    }

    pushJavaScope(initialNames = []) {
        const nextScope = new Set([...this.sharedJavaVars_, ...(initialNames || [])]);
        this.javaScopeStack_.push(nextScope);
        this.declaredJavaVars_ = nextScope;
    }

    popJavaScope() {
        if (this.javaScopeStack_.length > 1) {
            this.javaScopeStack_.pop();
        }
        this.declaredJavaVars_ = this.javaScopeStack_[this.javaScopeStack_.length - 1];
    }

    /**
     * Resolves inferred static Java type for a variable and emits either a typed declaration
     * on first assignment in scope or a clean reassignment on subsequent mutations.
     */
    emitJavaVariableAssignment(varName, valueExpr, fallbackType = null) {
        const cleanName = String(varName || 'x').trim() || 'x';
        const inferred = fallbackType || this.javaTypeInfo_?.varTypes?.get(cleanName) || 'Object';
        const activeScope = this.javaScopeStack_?.[this.javaScopeStack_.length - 1] || this.declaredJavaVars_;
        if (activeScope && !activeScope.has(cleanName)) {
            activeScope.add(cleanName);
            return `${inferred} ${cleanName} = ${valueExpr};\n`;
        }
        return `${cleanName} = ${valueExpr};\n`;
    }

    ensureScanner(preferVarName = 'sc') {
        this.addImport('java.util.Scanner');
        if (!this.definitions_) this.definitions_ = Object.create(null);
        if (!this.definitions_['scanner_init']) {
            this.definitions_['scanner_init'] = `// Shared console Scanner instance`;
        }
        if (!this.declaredJavaVars_) this.declaredJavaVars_ = new Set();
        if (!this.declaredJavaVars_.has(preferVarName)) {
            this.declaredJavaVars_.add(preferVarName);
        }
        return preferVarName;
    }

    /**
     * Override finish to add imports and wrap in class
     */
    finish(code) {
        // Get the base finished code
        const baseCode = super.finish(code);

        // Wrap in main class with imports
        const wrappedCode = this.wrapInMainClass(baseCode);

        // Clear imports for next generation
        this.imports_.clear();
        this.classImports_.clear();

        return wrappedCode;
    }

    /**
     * Normalizes brace-level indentation across generated Java blocks so else-if chains
     * and closing braces never drift by extra 4-space offsets.
     */
    normalizeBraceIndentation(text) {
        if (!text) return '';
        let depth = 0;
        const out = [];
        for (const rawLine of String(text).split('\n')) {
            const trimmed = rawLine.trim();
            if (!trimmed) continue;
            const startsWithClose = /^\}/.test(trimmed);
            const indentDepth = Math.max(0, depth - (startsWithClose ? 1 : 0));
            out.push('    '.repeat(indentDepth) + trimmed);
            const opens = (trimmed.match(/\{/g) || []).length;
            const closes = (trimmed.match(/\}/g) || []).length;
            depth = Math.max(0, depth + opens - closes);
        }
        return out.join('\n');
    }

    /**
     * Helper: Prefix each line with indentation (skip empty trailing lines)
     */
    prefixLines(text, prefix) {
        return text
            .split('\n')
            .map(line => (line.trim() ? prefix + line : ''))
            .join('\n');
    }

    /**
     * Helper: Scrub whitespace/comments (override from parent)
     */
    scrub_(block, code, thisOnly) {
        const nextBlock = block.nextConnection && block.nextConnection.targetBlock();
        if (nextBlock && !thisOnly) {
            return code + '\n' + this.blockToCode(nextBlock);
        }
        return code;
    }
}

// Create the Java generator instance
const javaGenerator = new JavaGenerator();

// Fail-safe blockToCode wrapper so missing block definitions never crash code generation
const originalJavaBlockToCode = javaGenerator.blockToCode;
javaGenerator.blockToCode = function (block, opt_thisOnly) {
  if (!block) return '';
  if (!javaGenerator.forBlock[block.type]) {
    console.warn(`[Java Generator] Missing generator for block "${block.type}". Using fallback comment.`);
    return `// ${block.type}\n`;
  }
  try {
    return originalJavaBlockToCode.call(javaGenerator, block, opt_thisOnly);
  } catch (err) {
    console.error(`[Java Generator] Error in generator for "${block.type}":`, err);
    return `// Error in ${block.type}: ${err.message}\n`;
  }
};

// Export to global scope for Blockly - THIS IS CRITICAL
globalThis.Java = javaGenerator;
globalThis.javaGenerator = javaGenerator;

import('./java/stage.js').catch(() => {});

// Also log to console for debugging
console.log('✅ Java generator initialized:', globalThis.Java ? 'SUCCESS' : 'FAILED');

export { javaGenerator };

