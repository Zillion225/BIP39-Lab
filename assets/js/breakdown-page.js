(function (window, $) {
    "use strict";

    $(function () {
        var state = window.Bip39Storage.load();
        if (!state) {
            window.AppUi.renderEmptyState($("#breakdown-content"));
            return;
        }

        $("#breakdown-content").removeClass("is-hidden");
        $("#breakdown-mode").text(state.combinedBits.length + " combined bits · " + state.groups.length + " groups");
        var rows = state.groups.map(function (group, index) {
            var bitOffset = index * 11;
            return "<tr>" +
                "<td>" + (index + 1) + "</td>" +
                '<td><code class="table-bits">' + window.AppUi.renderOriginBits(group, state.entropyBitLength, bitOffset) + "</code></td>" +
                '<td class="numeric">' + state.indices[index] + "</td>" +
                '<td class="word-cell">' + window.AppUi.escapeHtml(state.words[index]) + "</td>" +
                "</tr>";
        }).join("");
        $("#breakdown-rows").html(rows);
        $("#breakdown-mnemonic").text(state.mnemonic);

        var entropyBitsInFinalGroup = state.entropyBitLength % 11;
        if (entropyBitsInFinalGroup === 0) { entropyBitsInFinalGroup = 11; }
        $("#final-group-note").text(
            "Final group: " + entropyBitsInFinalGroup + " entropy bits + " + state.checksumLength + " checksum bits"
        );
        $("#copy-mnemonic").on("click", function () { window.AppUi.copyText(state.mnemonic, $(this)); });
    });
}(window, jQuery));
