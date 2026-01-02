import VARIANT from "@jitl/quickjs-singlefile-browser-release-sync";
import { newQuickJSWASMModuleFromVariant } from "quickjs-emscripten-core";

// Pipe console output to the page
const consoleEl = document.getElementById("console")!;
const originalLog = console.log;
const originalError = console.error;

console.log = (...args) => {
  originalLog(...args);
  consoleEl.textContent += args.join(" ") + "\n";
};

console.error = (...args) => {
  originalError(...args);
  consoleEl.textContent += "ERROR: " + args.join(" ") + "\n";
};

async function main() {
  console.log("Initializing QuickJS...");

  // Fails
  const iterations = 2 ** 15;
  // Succeeds
  // const iterations = 2 ** 15 - 1;

  // Initialize QuickJS
  const QuickJS = await newQuickJSWASMModuleFromVariant(VARIANT);
  const rt = QuickJS.newRuntime();
  const vm = rt.newContext();

  // Create a dummy host function (necessary to reproduce the bug, but why?)
  using _dummy = vm.newFunction("dummy", () => {
    return vm.newNumber(42);
  });

  const jsCode = `
      async function test() {
        return await Promise.resolve(123);
      }
  `;

  // Evaluate the code using QuickJS
  vm.evalCode(jsCode).unwrap();
  using testHandle = vm.getProp(vm.global, "test");

  let i = 0;
  for (i = 0; i < iterations; i++) {
    using clientPromise = vm.callFunction(testHandle, vm.undefined).unwrap();

    // Check promise state and resolve (like the larger project)
    const ps = vm.getPromiseState(clientPromise);

    if (ps.type === "pending") {
      const promise = vm.resolvePromise(clientPromise);
      promise.catch((err) => {
        const error = vm.dump(err);
        console.error("Error in promise:", error);
        err.dispose();
      });
      promise.then((value) => {
        value.dispose();
      });
    } else if (ps.type === "rejected") {
      const error = vm.dump(ps.error);
      throw new Error("Promise was rejected: " + JSON.stringify(error));
    }

    rt.executePendingJobs();
  }

  console.log("Completed iterations:", i);
}

main();
