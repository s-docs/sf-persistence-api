import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';
import { program } from 'commander';
import { consola } from 'consola';
import { Generator } from './generator';

program
    .name('sf-persist')
    .description('Apex Object Persistence Framework CLI')
    .version('1.0.0')
    .option('-i, --in <path>', 'Input .entity file or directory', process.cwd())
    .option('-o, --out <path>', 'Output directory for generated files', path.join(process.cwd(), 'force-app', 'main', 'default'))
    .option('-a, --org-alias <alias>', 'Salesforce CLI org alias to deploy to')
    .argument('[input]', 'Input .entity file or directory')
    .argument('[output]', 'Output directory for generated files')
    .parse(process.argv);

const options = program.opts();
const args = program.args;

const inputPath = path.resolve(args[0] || options.in);
const outputPath = path.resolve(args[1] || options.out);
const orgAlias = options.orgAlias;

const generator = new Generator(outputPath);

function getFiles(pathStr: string): string[] {
    if (!fs.existsSync(pathStr)) {
        consola.error(`Input path does not exist: ${pathStr}`);
        process.exit(1);
    }
    if (fs.statSync(pathStr).isFile()) {
        return [pathStr];
    }
    return fs.readdirSync(pathStr)
        .filter(f => f.endsWith('.entity'))
        .map(f => path.join(pathStr, f));
}

async function run() {
    try {
        const files = getFiles(inputPath);
        if (files.length === 0) {
            consola.warn('No .entity files found.');
            return;
        }

        consola.start(`Processing ${files.length} entity files...`);
        
        files.forEach(file => {
            consola.info(`Generating from: ${path.basename(file)}`);
            generator.generate(file);
        });

        consola.success(`Generation complete! Files written to: ${outputPath}`);

        if (orgAlias) {
            consola.info(`Synchronizing with org [${orgAlias}]...`);
            try {
                const cmd = `sf project deploy start --target-org ${orgAlias}`;
                consola.log(`Executing: ${cmd}`);
                execSync(cmd, { stdio: 'inherit' });
                consola.success(`Successfully deployed to org [${orgAlias}]`);
            } catch (error) {
                consola.error(`Deployment failed. Ensure Salesforce CLI is installed and org alias is valid.`);
            }
        }
    } catch (error: any) {
        consola.fatal(error);
        process.exit(1);
    }
}

run();
