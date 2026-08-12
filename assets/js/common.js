(function (window, $) {
    "use strict";

    function formatBinary(binary, groupSize) {
        var size = groupSize || 8;
        return binary.match(new RegExp(".{1," + size + "}", "g")).join(" ");
    }

    function formatHex(hex) {
        return hex.toUpperCase().match(/.{1,2}/g).join(" ");
    }

    function escapeHtml(value) {
        return $("<div>").text(value).html();
    }

    function renderOriginBits(bits, entropyBitLength, absoluteOffset) {
        return bits.split("").map(function (bit, localIndex) {
            var absoluteIndex = absoluteOffset + localIndex;
            var className = absoluteIndex < entropyBitLength ? "entropy-bit" : "checksum-bit";
            return '<span class="' + className + '">' + bit + "</span>";
        }).join("");
    }

    function showFeedback($button, message) {
        var original = $button.data("original-label") || $button.text();
        $button.data("original-label", original).text(message || "Copied").addClass("is-success");
        window.setTimeout(function () {
            $button.text(original).removeClass("is-success");
        }, 1400);
    }

    async function copyText(text, $button) {
        try {
            if (!navigator.clipboard || !navigator.clipboard.writeText) {
                throw new Error("Clipboard access is unavailable.");
            }
            await navigator.clipboard.writeText(text);
            showFeedback($button, "Copied");
        } catch (error) {
            showFeedback($button, "Copy unavailable");
        }
    }

    function renderEmptyState($container) {
        $container.html(
            '<section class="empty-state card">' +
            '<span class="eyebrow">Nothing to process yet</span>' +
            '<h1>No entropy is currently loaded.</h1>' +
            '<p>Generate or enter entropy on the Entropy page first.</p>' +
            '<a class="button button-primary" href="index.html">Go to Entropy Generator</a>' +
            "</section>"
        );
    }

    $(function () {
        var currentPage = window.location.pathname.split("/").pop() || "index.html";
        $(".site-nav a").each(function () {
            if ($(this).attr("href") === currentPage) {
                $(this).addClass("is-active").attr("aria-current", "page");
            }
        });

        $("#clear-session").on("click", function () {
            window.Bip39Storage.clear();
            $("[data-sensitive]").text("");
            window.location.href = "index.html?cleared=1";
        });
    });

    window.AppUi = {
        formatBinary: formatBinary,
        formatHex: formatHex,
        escapeHtml: escapeHtml,
        renderOriginBits: renderOriginBits,
        copyText: copyText,
        showFeedback: showFeedback,
        renderEmptyState: renderEmptyState
    };
}(window, jQuery));
