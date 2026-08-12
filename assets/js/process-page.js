(function (window, $) {
    "use strict";

    function renderGroups(state) {
        return state.groups.map(function (group, index) {
            var bitOffset = index * 11;
            return '<div class="bit-group"><span class="group-number">' + String(index + 1).padStart(2, "0") + '</span><code>' +
                window.AppUi.renderOriginBits(group, state.entropyBitLength, bitOffset) +
                '</code><span class="group-index">' + state.indices[index] + " → " + window.AppUi.escapeHtml(state.words[index]) + "</span></div>";
        }).join("");
    }

    function renderBitRange(bits, state, absoluteOffset) {
        return window.AppUi.renderOriginBits(bits, state.entropyBitLength, absoluteOffset);
    }

    $(function () {
        var state = window.Bip39Storage.load();
        if (!state) {
            window.AppUi.renderEmptyState($("#process-content"));
            return;
        }

        $("#process-content").removeClass("is-hidden");
        $("#mode-label").text(state.entropyBitLength + "-bit entropy → " + state.mnemonicSize + " words");
        $("#simple-entropy-title").text(state.entropyBitLength + " entropy bits");
        $("#simple-entropy-detail").text(state.entropyByteLength + " original input bytes");
        $("#simple-checksum-title").text(state.checksumLength + " checksum bits");
        $("#simple-combined-title").text(state.combinedBits.length + " combined bits");
        $("#simple-groups-title").text(state.mnemonicSize + " groups × 11 bits");
        $("#simple-mnemonic-title").text(state.mnemonicSize + " BIP-39 words");
        $("#simple-process-summary").text(
            state.entropyBitLength + " entropy bits + " + state.checksumLength + " checksum bits = " +
            state.combinedBits.length + " bits → " + state.mnemonicSize + " groups → " +
            state.mnemonicSize + " words"
        );
        $("#process-entropy").text(window.AppUi.formatBinary(state.entropyBinary));
        $("#sha-hex").text(window.AppUi.formatHex(state.sha256Hex));
        $("#sha-binary").html('<span class="hash-checksum-bit">' + state.sha256Binary.slice(0, state.checksumLength) + '</span>' + state.sha256Binary.slice(state.checksumLength));
        $("#checksum-value").text(state.checksum);
        $("#checksum-length").text(state.checksumLength + " bits");
        var entropyTailLength = Math.min(22, state.entropyBitLength);
        var entropyTail = state.entropyBinary.slice(-entropyTailLength);
        var entropyTailOffset = state.entropyBitLength - entropyTailLength;
        var finalGroup = state.groups[state.groups.length - 1];
        var finalGroupOffset = state.combinedBits.length - 11;
        var finalEntropyLength = 11 - state.checksumLength;
        var hashPreviewLength = Math.max(16, state.checksumLength + 8);

        $("#checksum-calculation").text(
            "CS = " + state.entropyBitLength + " ÷ 32 = " + state.checksumLength + " bits"
        );
        $("#append-calculation").text(
            state.entropyBitLength + " ENT + " + state.checksumLength + " CS = " + state.combinedBits.length + " bits"
        );
        $("#split-calculation").text(
            state.combinedBits.length + " ÷ 11 = " + state.mnemonicSize + " groups"
        );
        $("#assembly-entropy-size").text(state.entropyBitLength + " bits");
        $("#assembly-entropy-preview").html(
            '<span class="bit-ellipsis">…</span>' + renderBitRange(entropyTail, state, entropyTailOffset)
        );
        $("#assembly-checksum-size").text(state.checksumLength + " bits");
        $("#assembly-checksum-bits").html(renderBitRange(state.checksum, state, state.entropyBitLength));
        $("#assembly-checksum-source").html(
            "SHA-256 starts with <code>" +
            '<span class="hash-checksum-bit">' + state.checksum + "</span>" +
            state.sha256Binary.slice(state.checksumLength, hashPreviewLength) + "…</code>"
        );
        $("#assembly-result-size").text(state.combinedBits.length + " bits");
        $("#assembly-result-preview").html(
            '<span class="bit-ellipsis">…</span>' +
            renderBitRange(entropyTail + state.checksum, state, entropyTailOffset)
        );
        $("#boundary-explanation").text(
            "In this example, the final " + state.checksumLength + " gold bits come from the start of SHA-256. " +
            "They begin only after all " + state.entropyBitLength + " cyan entropy bits have ended."
        );
        $("#boundary-preview").html(
            '<span class="bit-ellipsis">…</span>' +
            renderBitRange(entropyTail, state, entropyTailOffset) +
            '<span class="append-boundary" aria-hidden="true"></span>' +
            renderBitRange(state.checksum, state, state.entropyBitLength)
        );
        $("#final-group-preview").html(renderBitRange(finalGroup, state, finalGroupOffset));
        $("#final-group-equation").text(
            finalEntropyLength + " entropy bits + " + state.checksumLength + " checksum bits = 11 bits"
        );
        $("#combined-bits").html(window.AppUi.renderOriginBits(state.combinedBits, state.entropyBitLength, 0));
        $("#combined-equation").text(state.entropyBitLength + " entropy bits + " + state.checksumLength + " checksum bits = " + state.combinedBits.length + " bits");
        $("#formula-values").html(
            "ENT = " + state.entropyBitLength + "<br>CS = " + state.checksumLength + "<br><strong>(" +
            state.entropyBitLength + " + " + state.checksumLength + ") / 11<br>= " + state.mnemonicSize + " words</strong>"
        );
        $("#bit-groups").html(renderGroups(state));
        $("#process-mnemonic").text(state.mnemonic);

        $("#copy-sha").on("click", function () { window.AppUi.copyText(state.sha256Hex, $(this)); });
        $("#copy-combined").on("click", function () { window.AppUi.copyText(state.combinedBits, $(this)); });
    });
}(window, jQuery));
