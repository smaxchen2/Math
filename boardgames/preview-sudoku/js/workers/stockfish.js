// Loads Stockfish 19 lite. Plain instantiation is used so the server's file type for .wasm does not matter.
WebAssembly.instantiateStreaming = async (res, imports) => WebAssembly.instantiate(await (await res).arrayBuffer(), imports);
importScripts('../../vendor/stockfish/stockfish-19-lite-single.js');
