const expectedMajor = 22;
const actualMajor = Number.parseInt(process.versions.node.split(".")[0] ?? "", 10);

console.log(`Node process version: ${process.version}`);
console.log(`Node process platform: ${process.platform}`);
console.log(`Node process architecture: ${process.arch}`);

if (actualMajor !== expectedMajor) {
    throw new Error(
        `Node.js ${expectedMajor}.x is required; received ${process.version}.`
    );
}
