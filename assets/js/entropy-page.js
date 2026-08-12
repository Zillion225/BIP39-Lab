(function (window, $) {
    "use strict";

    var currentState = null;

    function selectedBitLength() {
        return parseInt($("input[name='mnemonic-size']:checked").val(), 10);
    }

    function selectedSource() {
        return $("input[name='random-source']:checked").val();
    }

    function updateFlowUi() {
        var bitLength = selectedBitLength();
        var byteLength = bitLength / 8;
        var checksumLength = bitLength / 32;
        var combinedLength = bitLength + checksumLength;
        var wordCount = combinedLength / 11;
        var source = selectedSource();
        var sourceTitle;
        var sourceDetail;

        if (source === "Math.random()") {
            sourceTitle = "Math.random() × " + byteLength;
            sourceDetail = "Generate one byte (0–255) per call";
        } else if (source === "Web Crypto API") {
            sourceTitle = "crypto.getRandomValues()";
            sourceDetail = "Fill one Uint8Array(" + byteLength + ")";
        } else {
            sourceTitle = "Parse manual HEX";
            sourceDetail = "Read exactly " + (bitLength / 4) + " hex characters";
        }

        $("#flow-source-title").text(sourceTitle);
        $("#flow-source-detail").text(sourceDetail);
        $("#flow-entropy-title").text(byteLength + " entropy bytes");
        $("#flow-entropy-detail").text("Preserve all " + bitLength + " bits");
        $("#flow-hash-detail").text("Hash the original " + byteLength + " bytes");
        $("#flow-checksum-title").text("Take " + checksumLength + " checksum bits");
        $("#flow-checksum-detail").text("SHA-256 prefix → append to entropy");
        $("#flow-groups-title").text(wordCount + " groups × 11 bits");
        $("#flow-groups-detail").text(combinedLength + " combined bits ÷ 11");
        $("#flow-words-title").text(wordCount + "-word mnemonic");
        $("#flow-words-detail").text("Index 0–2047 → local word list");
    }

    function updateSizeUi() {
        var bitLength = selectedBitLength();
        var hexLength = bitLength / 4;
        $("#size-summary").text(bitLength + "-bit entropy · " + (bitLength / 8) + " bytes");
        $("#manual-entropy").attr("maxlength", hexLength).attr("placeholder", hexLength + " hexadecimal characters");
        $("#manual-requirement").text(hexLength + " hexadecimal characters = " + bitLength + " bits");
        $("#manual-error").text("");
        updateFlowUi();
    }

    function updateSourceUi() {
        var isManual = selectedSource() === "Manual Entropy";
        $("#manual-panel").toggleClass("is-visible", isManual);
        $("#generate-entropy").toggle(!isManual);
        updateFlowUi();
    }

    function generateMathRandom(byteLength) {
        var bytes = new Uint8Array(byteLength);
        for (var index = 0; index < byteLength; index += 1) {
            bytes[index] = Math.floor(Math.random() * 256);
        }
        return bytes;
    }

    function generateWebCrypto(byteLength) {
        if (!window.crypto || !window.crypto.getRandomValues) {
            throw new Error("The Web Crypto random API is unavailable in this browser.");
        }
        var bytes = new Uint8Array(byteLength);
        window.crypto.getRandomValues(bytes);
        return bytes;
    }

    async function processBytes(bytes, source) {
        try {
            var state = await window.Bip39.processEntropyHex(window.Bip39.bytesToHex(bytes), source);
            window.Bip39Storage.save(state);
            renderResults(state);
        } catch (error) {
            $("#page-error").text(error.message);
        }
    }

    function renderResults(state) {
        currentState = state;
        $("#page-error").text("");
        $("#entropy-results").removeClass("is-hidden");
        $("#result-bit-length").text(state.entropyBitLength + " bits");
        $("#result-byte-length").text(state.entropyByteLength + " bytes");
        $("#result-source").text(state.randomSource);
        $("#entropy-binary").text(window.AppUi.formatBinary(state.entropyBinary));
        $("#entropy-hex").text(window.AppUi.formatHex(state.entropyHex));
        $("#entropy-decimal").text(state.entropyDecimal);
        $("#security-label").toggleClass("insecure", state.randomSource === "Math.random()")
            .text(state.randomSource === "Math.random()" ? "NOT cryptographically secure · Educational demonstration only" :
                state.randomSource === "Web Crypto API" ? "Cryptographically secure random source · Browser / OS CSPRNG" : "User-supplied hexadecimal entropy");
        $("#continue-links").removeClass("is-hidden");
        $("#entropy-results")[0].scrollIntoView({ behavior: "smooth", block: "start" });
    }

    function validateManualHex(value, bitLength) {
        var normalized = value.replace(/\s/g, "").toLowerCase();
        var requiredLength = bitLength / 4;
        if (!normalized) {
            return { error: "Enter hexadecimal entropy before processing." };
        }
        if (!/^[0-9a-f]+$/.test(normalized)) {
            return { error: "Use hexadecimal characters only: 0–9 and A–F." };
        }
        if (normalized.length !== requiredLength) {
            return { error: "This mode requires exactly " + requiredLength + " hexadecimal characters; you entered " + normalized.length + "." };
        }
        return { value: normalized };
    }

    $(function () {
        $("input[name='mnemonic-size']").on("change", updateSizeUi);
        $("input[name='random-source']").on("change", updateSourceUi);

        $("#generate-entropy").on("click", function () {
            var bitLength = selectedBitLength();
            var source = selectedSource();
            try {
                var bytes = source === "Math.random()" ? generateMathRandom(bitLength / 8) : generateWebCrypto(bitLength / 8);
                processBytes(bytes, source);
            } catch (error) {
                $("#page-error").text(error.message);
            }
        });

        $("#process-manual").on("click", function () {
            var validation = validateManualHex($("#manual-entropy").val(), selectedBitLength());
            if (validation.error) {
                $("#manual-error").text(validation.error);
                return;
            }
            $("#manual-error").text("");
            processBytes(window.Bip39.hexToBytes(validation.value), "Manual Entropy");
        });

        $("[data-test-vector]").on("click", function () {
            var bitLength = parseInt($(this).data("test-vector"), 10);
            $("input[name='mnemonic-size'][value='" + bitLength + "']").prop("checked", true);
            $("input[name='random-source'][value='Manual Entropy']").prop("checked", true);
            updateSizeUi();
            updateSourceUi();
            $("#manual-entropy").val("0".repeat(bitLength / 4));
            processBytes(new Uint8Array(bitLength / 8), "Manual Entropy · all-zero test vector");
        });

        $("#copy-binary").on("click", function () {
            if (currentState) { window.AppUi.copyText(currentState.entropyBinary, $(this)); }
        });
        $("#copy-hex").on("click", function () {
            if (currentState) { window.AppUi.copyText(currentState.entropyHex, $(this)); }
        });

        updateSizeUi();
        updateSourceUi();
        var stored = window.Bip39Storage.load();
        if (stored) {
            renderResults(stored);
        }
    });
}(window, jQuery));
