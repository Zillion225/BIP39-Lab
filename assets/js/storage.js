(function (window) {
    "use strict";

    var STORAGE_KEY = "bip39EducationalLabState";

    function isValidHex(hex, bitLength) {
        return typeof hex === "string" &&
            /^[0-9a-f]+$/i.test(hex) &&
            (bitLength === 128 || bitLength === 256) &&
            hex.length === bitLength / 4;
    }

    function isValidState(state) {
        if (!state || !isValidHex(state.entropyHex, state.entropyBitLength)) {
            return false;
        }
        var expectedChecksumLength = state.entropyBitLength / 32;
        var expectedWordCount = state.entropyBitLength === 128 ? 12 : 24;
        return typeof state.entropyBinary === "string" && state.entropyBinary.length === state.entropyBitLength &&
            /^[01]+$/.test(state.entropyBinary) &&
            typeof state.sha256Hex === "string" && /^[0-9a-f]{64}$/i.test(state.sha256Hex) &&
            typeof state.sha256Binary === "string" && /^[01]{256}$/.test(state.sha256Binary) &&
            typeof state.checksum === "string" && state.checksum.length === expectedChecksumLength &&
            typeof state.combinedBits === "string" && state.combinedBits.length === state.entropyBitLength + expectedChecksumLength &&
            Array.isArray(state.groups) && state.groups.length === expectedWordCount && state.groups.every(function (group) { return /^[01]{11}$/.test(group); }) &&
            Array.isArray(state.indices) && state.indices.length === expectedWordCount && state.indices.every(function (index) { return Number.isInteger(index) && index >= 0 && index <= 2047; }) &&
            Array.isArray(state.words) && state.words.length === expectedWordCount &&
            typeof state.mnemonic === "string";
    }

    function save(state) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function load() {
        var raw = sessionStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return null;
        }

        try {
            var state = JSON.parse(raw);
            if (!isValidState(state)) {
                clear();
                return null;
            }
            return state;
        } catch (error) {
            clear();
            return null;
        }
    }

    function clear() {
        sessionStorage.removeItem(STORAGE_KEY);
    }

    window.Bip39Storage = {
        key: STORAGE_KEY,
        save: save,
        load: load,
        clear: clear
    };
}(window));
