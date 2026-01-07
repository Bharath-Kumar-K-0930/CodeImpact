
import fs from 'fs';
import path from 'path';
import { parse } from '@babel/parser';
import traverse from '@babel/traverse';

// Helper to read file content
const readFile = (filePath) => {
    try {
        return fs.readFileSync(filePath, 'utf-8');
    } catch (e) {
        console.error(`Error reading file ${filePath}:`, e);
        return '';
    }
};

/**
 * Parses a file and extracts dependencies (imports) and exports.
 * @param {string} filePath - Absolute path to the file.
 * @returns {object} { imports: string[], exports: string[] }
 */
export const parseFile = (filePath) => {
    const content = readFile(filePath);
    if (!content) return { imports: [], exports: [] };

    const dependencies = new Set();
    const exportsList = new Set();

    // Determine file type for parser plugins
    const isTS = filePath.endsWith('.ts') || filePath.endsWith('.tsx');
    const isJSX = filePath.endsWith('.jsx') || filePath.endsWith('.tsx');

    const plugins = ['decorators-legacy', 'classProperties'];
    if (isTS) plugins.push('typescript');
    if (isJSX) plugins.push('jsx');

    try {
        const ast = parse(content, {
            sourceType: 'module',
            plugins: plugins
        });

        // Use traverse.default if using CommonJS/ESM interop, or just traverse
        const visitor = {
            ImportDeclaration({ node }) {
                // import x from './x'
                if (node.source && node.source.value) {
                    dependencies.add(node.source.value);
                }
            },
            CallExpression({ node }) {
                // require('./x') or import('./x')
                if (
                    (node.callee.name === 'require' || node.callee.type === 'Import') &&
                    node.arguments.length > 0 &&
                    node.arguments[0].type === 'StringLiteral'
                ) {
                    dependencies.add(node.arguments[0].value);
                }
            },
            ExportNamedDeclaration({ node }) {
                // export { x } from './x' (re-export)
                if (node.source && node.source.value) {
                    dependencies.add(node.source.value);
                }
                // export const x = ...
                if (node.declaration) {
                    if (node.declaration.declarations) {
                        node.declaration.declarations.forEach(decl => {
                            if (decl.id.name) exportsList.add(decl.id.name);
                        });
                    } else if (node.declaration.id) {
                        // export function foo() {}
                        exportsList.add(node.declaration.id.name);
                    }
                }
            },
            ExportAllDeclaration({ node }) {
                // export * from './x'
                if (node.source && node.source.value) {
                    dependencies.add(node.source.value);
                }
            },
            ExportDefaultDeclaration({ node }) {
                exportsList.add('default');
            }
        };

        // Babel traverse is tricky with ESM in some setups, ensuring we access default if needed.
        // For simplicity assuming standard import works or we handle default.
        const traverseFn = traverse.default || traverse;
        traverseFn(ast, visitor);

    } catch (error) {
        console.warn(`Failed to parse ${filePath}: ${error.message}`);
    }

    return {
        imports: Array.from(dependencies),
        exports: Array.from(exportsList)
    };
};
