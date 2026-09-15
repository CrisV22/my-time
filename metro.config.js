// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Adiciona suporte a arquivos .wasm para o expo-sqlite na Web
config.resolver.assetExts.push("wasm");

module.exports = config;
