(function (window) {
    "use strict";

    function hexToBytes(hex) {
        var normalized = hex.replace(/\s/g, "").toLowerCase();
        if (!/^[0-9a-f]+$/.test(normalized) || normalized.length % 2 !== 0) {
            throw new Error("Entropy must contain complete hexadecimal bytes.");
        }
        var bytes = new Uint8Array(normalized.length / 2);
        for (var index = 0; index < bytes.length; index += 1) {
            bytes[index] = parseInt(normalized.slice(index * 2, index * 2 + 2), 16);
        }
        return bytes;
    }

    function bytesToHex(bytes) {
        return Array.from(bytes, function (byte) {
            return byte.toString(16).padStart(2, "0");
        }).join("");
    }

    function bytesToBinary(bytes) {
        return Array.from(bytes, function (byte) {
            return byte.toString(2).padStart(8, "0");
        }).join("");
    }

    function binaryToBigIntDecimal(binary) {
        return BigInt("0b" + binary).toString(10);
    }

    async function sha256(bytes) {
        if (!window.crypto || !window.crypto.subtle) {
            throw new Error("The Web Crypto SHA-256 API is unavailable in this browser.");
        }
        return new Uint8Array(await window.crypto.subtle.digest("SHA-256", bytes));
    }

    function calculateChecksumLength(entropyBitLength) {
        if (entropyBitLength !== 128 && entropyBitLength !== 256) {
            throw new Error("Only 128-bit and 256-bit entropy are supported.");
        }
        return entropyBitLength / 32;
    }

    function extractChecksumBits(hashBinary, checksumLength) {
        return hashBinary.slice(0, checksumLength);
    }

    function combineEntropyAndChecksum(entropyBinary, checksumBits) {
        return entropyBinary + checksumBits;
    }

    function splitInto11BitGroups(combinedBits) {
        if (combinedBits.length % 11 !== 0) {
            throw new Error("The combined bit sequence cannot be divided into 11-bit groups.");
        }
        var groups = [];
        for (var offset = 0; offset < combinedBits.length; offset += 11) {
            groups.push(combinedBits.slice(offset, offset + 11));
        }
        return groups;
    }

    function groupToIndex(group) {
        if (!/^[01]{11}$/.test(group)) {
            throw new Error("Every mnemonic group must contain exactly 11 bits.");
        }
        return parseInt(group, 2);
    }

    function indicesToMnemonic(indices) {
        if (!Array.isArray(window.BIP39_ENGLISH_WORDS) || window.BIP39_ENGLISH_WORDS.length !== 2048) {
            throw new Error("The local BIP-39 English word list failed its integrity check.");
        }
        return indices.map(function (index) {
            return window.BIP39_ENGLISH_WORDS[index];
        });
    }

    async function processEntropyHex(entropyHex, randomSource) {
        var normalizedHex = entropyHex.replace(/\s/g, "").toLowerCase();
        var entropyBytes = hexToBytes(normalizedHex);
        var entropyBitLength = entropyBytes.length * 8;
        var checksumLength = calculateChecksumLength(entropyBitLength);
        var entropyBinary = bytesToBinary(entropyBytes);
        var hashBytes = await sha256(entropyBytes);
        var hashHex = bytesToHex(hashBytes);
        var hashBinary = bytesToBinary(hashBytes);
        var checksum = extractChecksumBits(hashBinary, checksumLength);
        var combinedBits = combineEntropyAndChecksum(entropyBinary, checksum);
        var groups = splitInto11BitGroups(combinedBits);
        var indices = groups.map(groupToIndex);
        var words = indicesToMnemonic(indices);

        return {
            entropyHex: normalizedHex,
            entropyBinary: entropyBinary,
            entropyDecimal: binaryToBigIntDecimal(entropyBinary),
            entropyBitLength: entropyBitLength,
            entropyByteLength: entropyBytes.length,
            mnemonicSize: words.length,
            randomSource: randomSource,
            sha256Hex: hashHex,
            sha256Binary: hashBinary,
            checksum: checksum,
            checksumLength: checksumLength,
            combinedBits: combinedBits,
            groups: groups,
            indices: indices,
            words: words,
            mnemonic: words.join(" ")
        };
    }

    window.Bip39 = {
        hexToBytes: hexToBytes,
        bytesToHex: bytesToHex,
        bytesToBinary: bytesToBinary,
        binaryToBigIntDecimal: binaryToBigIntDecimal,
        sha256: sha256,
        calculateChecksumLength: calculateChecksumLength,
        extractChecksumBits: extractChecksumBits,
        combineEntropyAndChecksum: combineEntropyAndChecksum,
        splitInto11BitGroups: splitInto11BitGroups,
        groupToIndex: groupToIndex,
        indicesToMnemonic: indicesToMnemonic,
        processEntropyHex: processEntropyHex
    };
}(window));
