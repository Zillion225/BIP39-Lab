(function (window, $) {
    "use strict";

    function createRow(word, index) {
        return '<tr id="word-' + index + '" data-word="' + word + '"><td>' + index + '</td><td><code>' +
            index.toString(2).padStart(11, "0") + '</code></td><td class="word-cell">' + word + "</td></tr>";
    }

    function renderRows(words) {
        var html = words.map(function (word, index) { return createRow(word, index); }).join("");
        $("#wordlist-rows").html(html);
        $("#word-count").text(words.length + " official English words");
    }

    $(function () {
        var words = window.BIP39_ENGLISH_WORDS;
        if (!Array.isArray(words) || words.length !== 2048) {
            $("#wordlist-error").text("The local word list failed its 2,048-word integrity check.");
            return;
        }
        renderRows(words);

        $("#word-search").on("input", function () {
            var query = $(this).val().trim().toLowerCase();
            $("#wordlist-rows tr").each(function () {
                // Read the raw attribute: jQuery's .data() coerces words such as
                // "false" into booleans, which would break string searching.
                $(this).toggle($(this).attr("data-word").indexOf(query) !== -1);
            });
            $("#visible-count").text(query ? $("#wordlist-rows tr:visible").length + " matches" : "");
        });

        function jumpToIndex() {
            var raw = $("#jump-index").val().trim();
            var index = Number(raw);
            if (raw === "" || !Number.isInteger(index) || index < 0 || index > 2047) {
                $("#jump-error").text("Enter a whole-number index from 0 to 2047.");
                return;
            }
            $("#jump-error").text("");
            $("#word-search").val("").trigger("input");
            var $row = $("#word-" + index);
            $row[0].scrollIntoView({ behavior: "smooth", block: "center" });
            $row.addClass("row-highlight");
            window.setTimeout(function () { $row.removeClass("row-highlight"); }, 2200);
        }

        $("#jump-go").on("click", jumpToIndex);
        $("#jump-index").on("keydown", function (event) {
            if (event.key === "Enter") { jumpToIndex(); }
        });
    });
}(window, jQuery));
