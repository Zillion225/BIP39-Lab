(function (window, $) {
    "use strict";

    var storedState = window.Bip39Storage.load();
    var activeBitLength = storedState ? storedState.entropyBitLength : 128;
    var currentFlowData = null;
    var scale = 0.82;
    var panX = 24;
    var panY = 0;
    var isDragging = false;
    var dragStartX = 0;
    var dragStartY = 0;
    var panStartX = 0;
    var panStartY = 0;
    var minimumScale = 0.25;
    var maximumScale = 1.6;
    var viewport;
    var world;
    var shell;

    function hexToBinary(hex) {
        return hex.split("").map(function (character) {
            return parseInt(character, 16).toString(2).padStart(4, "0");
        }).join("");
    }

    function previewHex(hex, byteCount) {
        return hex.slice(0, byteCount * 2).toUpperCase().match(/.{2}/g).join(" ");
    }

    function illustrativeState(bitLength) {
        var checksum = bitLength === 128 ? "0011" : "01100110";
        var hashHex = bitLength === 128 ?
            "374708fff7719dd5979ec875d56cd2286f6d3cf7ec317a3b25632aab28ec37bb" :
            "66687aadf862bd776c8fc18b8e9f8e20089714856ee233b3902a591d0d5f2925";
        var entropyHex = "0".repeat(bitLength / 4);
        var combinedBits = "0".repeat(bitLength) + checksum;
        var groups = [];
        var indices = [];
        var offset;

        for (offset = 0; offset < combinedBits.length; offset += 11) {
            groups.push(combinedBits.slice(offset, offset + 11));
        }
        indices = groups.map(function (group) { return parseInt(group, 2); });

        return {
            entropyHex: entropyHex,
            entropyBitLength: bitLength,
            entropyByteLength: bitLength / 8,
            randomSource: "All-zero teaching example",
            sha256Hex: hashHex,
            sha256Binary: hexToBinary(hashHex),
            checksum: checksum,
            checksumLength: bitLength / 32,
            combinedBits: combinedBits,
            groups: groups,
            indices: indices,
            words: groups.map(function (group, index) {
                if (index === groups.length - 1) {
                    return bitLength === 128 ? "about" : "art";
                }
                return "abandon";
            })
        };
    }

    function sourceDescription(state, hasSession) {
        var byteLength = state.entropyByteLength;
        var source = hasSession ? state.randomSource : "Random source";
        var explanation;

        if (source.indexOf("Math.random()") === 0) {
            explanation = byteLength + " small random results are joined together";
        } else if (source.indexOf("Web Crypto API") === 0) {
            explanation = "The browser securely fills " + byteLength + " random bytes";
        } else if (source.indexOf("Manual Entropy") === 0) {
            explanation = (state.entropyBitLength / 4) + " typed HEX characters become " + byteLength + " bytes";
        } else {
            explanation = "For this example, " + byteLength + " zero bytes make the steps easy to follow";
        }

        return { title: source, explanation: explanation };
    }

    function buildFlowData(bitLength) {
        var hasSession = Boolean(storedState && storedState.entropyBitLength === bitLength);
        var state = hasSession ? storedState : illustrativeState(bitLength);
        var byteLength = state.entropyByteLength;
        var checksumLength = state.checksumLength;
        var combinedLength = state.combinedBits.length;
        var wordCount = state.groups.length;
        var source = sourceDescription(state, hasSession);
        var firstBytes = previewHex(state.entropyHex, 4);
        var hashPreview = previewHex(state.sha256Hex, 4);
        var firstGroup = state.groups[0];
        var secondGroup = state.groups[1];
        var lastGroup = state.groups[state.groups.length - 1];
        var lastIndex = state.indices[state.indices.length - 1];
        var lastWord = state.words[state.words.length - 1];
        var mnemonicPreview = state.words.slice(0, 4).join(" ") + " … " + lastWord;

        return {
            bitLength: bitLength,
            byteLength: byteLength,
            checksumLength: checksumLength,
            combinedLength: combinedLength,
            wordCount: wordCount,
            hasSession: hasSession,
            sourceTitle: source.title,
            sourceOperation: source.explanation,
            nodes: [
                { kicker: "Random source", title: "Generate entropy bytes", description: "Create exactly " + byteLength + " bytes. Each byte contains 8 bits and has a value from 0 to 255.", example: source.explanation + "; first bytes: " + firstBytes, term: source.title },
                { kicker: "Entropy · ENT", title: "Preserve the exact binary value", description: "Convert each byte to 8 binary digits and preserve every leading zero, producing exactly " + bitLength + " entropy bits.", example: firstBytes + " … = " + byteLength + " bytes × 8 = " + bitLength + " bits", term: "Entropy" },
                { kicker: "SHA-256 branch", title: "Hash the original entropy bytes", description: "Hash the byte array itself. The digest is always 256 bits; it supplies checksum bits but does not replace the entropy.", example: "SHA-256 begins " + hashPreview + " … and contains 256 bits", term: "SHA-256 hash" },
                { kicker: "Checksum · CS", title: "Take the first CS hash bits", description: "Calculate CS = ENT / 32, then read exactly that many bits from the beginning of the SHA-256 binary digest.", example: "Hash begins " + state.sha256Binary.slice(0, checksumLength + 6) + "… → checksum = " + state.checksum, term: "Checksum" },
                { kicker: "Entropy + Checksum", title: "Append checksum after entropy", description: "Keep the original entropy unchanged and add only the short checksum suffix. The full SHA-256 hash is not appended.", example: bitLength + " entropy bits + " + checksumLength + " checksum bits = " + combinedLength + " combined bits", term: "Concatenation" },
                { kicker: "11-bit groups", title: "Split from left to right", description: "Divide the combined bit sequence into consecutive 11-bit groups without changing their order.", example: firstGroup + " | " + secondGroup + " | … | " + lastGroup + " = " + wordCount + " groups", term: "Bit grouping" },
                { kicker: "Decimal indices", title: "Convert each group to 0–2047", description: "Interpret every 11-bit group as an unsigned binary integer. These values are already zero-based word-list indices.", example: firstGroup + "₂ → " + state.indices[0] + "; last: " + lastGroup + "₂ → " + lastIndex, term: "Binary-to-decimal conversion" },
                { kicker: "Word-list lookup", title: "Look up one word per index", description: "Use the official 2,048-word English list without sorting it: word = wordList[index].", example: state.indices[0] + " → " + state.words[0] + "; last: " + lastIndex + " → " + lastWord, term: "BIP-39 English word list" },
                { kicker: "BIP-39 mnemonic", title: "Join words in the same order", description: "Join all looked-up words with spaces. The algorithm ends at the valid " + wordCount + "-word mnemonic.", example: mnemonicPreview, term: "Mnemonic / Recovery Phrase" }
            ]
        };
    }

    function renderFlow(bitLength) {
        var data = buildFlowData(bitLength);
        activeBitLength = bitLength;
        currentFlowData = data;

        $("[data-flow-bits]").each(function () {
            var isActive = parseInt($(this).data("flow-bits"), 10) === bitLength;
            $(this).attr("aria-pressed", isActive ? "true" : "false").toggleClass("is-active", isActive);
        });

        $("#flow-context").html(
            data.hasSession ?
                '<span class="context-dot"></span><strong>Using your current session</strong><span>' + window.AppUi.escapeHtml(data.sourceTitle) + " · " + data.wordCount + " words</span>" :
                '<span class="context-dot is-example"></span><strong>All-zero teaching example</strong><span>Simple repeated values make every change easy to follow.</span>'
        );

        $("#source-operation").text(data.sourceOperation);
        $("#source-output").text(data.byteLength + " bytes = " + data.bitLength + " bits");
        $("#source-example").text(data.nodes[0].example);
        $("#entropy-example").text(data.nodes[1].example);
        $("#hash-example").text(data.nodes[2].example);
        $("#checksum-example").text(data.nodes[3].example);
        $("#combined-example").text(data.nodes[4].example);
        $("#groups-example").text(data.nodes[5].example);
        $("#indices-example").text(data.nodes[6].example);
        $("#lookup-example").text(data.nodes[7].example);
        $("#mnemonic-example").text(data.nodes[8].example);
    }

    function clamp(value, minimum, maximum) {
        return Math.min(maximum, Math.max(minimum, value));
    }

    function updateBoard() {
        world.style.transform = "translate(" + panX + "px, " + panY + "px) scale(" + scale + ")";
        viewport.style.backgroundPosition = panX + "px " + panY + "px";
        $("#zoom-level").text(Math.round(scale * 100) + "%");
    }

    function zoomAt(viewX, viewY, nextScale) {
        var newScale = clamp(nextScale, minimumScale, maximumScale);
        var worldX = (viewX - panX) / scale;
        var worldY = (viewY - panY) / scale;
        panX = viewX - worldX * newScale;
        panY = viewY - worldY * newScale;
        scale = newScale;
        updateBoard();
    }

    function zoomFromCenter(amount) {
        zoomAt(viewport.clientWidth / 2, viewport.clientHeight / 2, scale + amount);
    }

    function resetView() {
        scale = viewport.clientWidth < 700 ? 0.56 : 0.72;
        panX = viewport.clientWidth < 700 ? 18 : 36;
        panY = viewport.clientHeight / 2 - 790 * scale;
        updateBoard();
        $("#board-status").text("View reset near the entropy and checksum branches.");
    }

    function fitFlow() {
        var contentLeft = 75;
        var contentTop = 65;
        var contentWidth = 2295;
        var contentHeight = 1870;
        var fittedScale = Math.min(
            (viewport.clientWidth - 72) / contentWidth,
            (viewport.clientHeight - 72) / contentHeight,
            1
        );
        scale = clamp(fittedScale, minimumScale, maximumScale);
        panX = (viewport.clientWidth - contentWidth * scale) / 2 - contentLeft * scale;
        panY = (viewport.clientHeight - contentHeight * scale) / 2 - contentTop * scale;
        updateBoard();
        $("#board-status").text("The complete branching BIP-39 flow is fitted inside the board.");
    }

    function fullscreenElement() {
        return document.fullscreenElement || document.webkitFullscreenElement;
    }

    function requestFullscreen(element) {
        if (element.requestFullscreen) {
            return element.requestFullscreen();
        }
        if (element.webkitRequestFullscreen) {
            element.webkitRequestFullscreen();
            return Promise.resolve();
        }
        return Promise.reject(new Error("Full Screen is unavailable in this browser."));
    }

    function exitFullscreen() {
        if (document.exitFullscreen) {
            return document.exitFullscreen();
        }
        if (document.webkitExitFullscreen) {
            document.webkitExitFullscreen();
            return Promise.resolve();
        }
        return Promise.resolve();
    }

    function toggleFullscreen() {
        var action = fullscreenElement() ? exitFullscreen() : requestFullscreen(shell);
        action.catch(function () {
            $("#board-status").text("Full Screen could not be opened. Try your browser's full-screen control instead.");
        });
    }

    function updateFullscreenButton() {
        $("#toggle-fullscreen").text(fullscreenElement() ? "Exit Full Screen" : "Full Screen");
        window.requestAnimationFrame(updateBoard);
    }

    function roundedRectangle(context, x, y, width, height, radius) {
        context.beginPath();
        context.moveTo(x + radius, y);
        context.lineTo(x + width - radius, y);
        context.quadraticCurveTo(x + width, y, x + width, y + radius);
        context.lineTo(x + width, y + height - radius);
        context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
        context.lineTo(x + radius, y + height);
        context.quadraticCurveTo(x, y + height, x, y + height - radius);
        context.lineTo(x, y + radius);
        context.quadraticCurveTo(x, y, x + radius, y);
        context.closePath();
    }

    function wrapCanvasText(context, text, x, y, maxWidth, lineHeight, maximumLines) {
        var words = text.split(" ");
        var lines = [];
        var currentLine = "";
        var index;

        for (index = 0; index < words.length; index += 1) {
            var candidate = currentLine ? currentLine + " " + words[index] : words[index];
            if (context.measureText(candidate).width > maxWidth && currentLine) {
                lines.push(currentLine);
                currentLine = words[index];
            } else {
                currentLine = candidate;
            }
        }
        if (currentLine) {
            lines.push(currentLine);
        }
        if (lines.length > maximumLines) {
            lines = lines.slice(0, maximumLines);
            while (context.measureText(lines[maximumLines - 1] + "…").width > maxWidth) {
                lines[maximumLines - 1] = lines[maximumLines - 1].slice(0, -1);
            }
            lines[maximumLines - 1] += "…";
        }
        lines.forEach(function (line, lineIndex) {
            context.fillText(line, x, y + lineIndex * lineHeight);
        });
        return y + lines.length * lineHeight;
    }

    function drawArrow(context, fromX, fromY, toX, toY) {
        var angle = Math.atan2(toY - fromY, toX - fromX);
        var headLength = 18;
        context.strokeStyle = "#58d6c7";
        context.lineWidth = 4;
        context.beginPath();
        context.moveTo(fromX, fromY);
        context.lineTo(toX, toY);
        context.stroke();
        context.beginPath();
        context.moveTo(toX, toY);
        context.lineTo(toX - headLength * Math.cos(angle - Math.PI / 6), toY - headLength * Math.sin(angle - Math.PI / 6));
        context.lineTo(toX - headLength * Math.cos(angle + Math.PI / 6), toY - headLength * Math.sin(angle + Math.PI / 6));
        context.closePath();
        context.fillStyle = "#58d6c7";
        context.fill();
    }

    function drawExportNode(context, node, step, x, y, width, height, highlight) {
        context.fillStyle = highlight ? "#13302f" : "#122129";
        context.strokeStyle = highlight ? "#58d6c7" : "#29404d";
        context.lineWidth = 2;
        roundedRectangle(context, x, y, width, height, 22);
        context.fill();
        context.stroke();

        context.fillStyle = "#58d6c7";
        context.font = "700 16px Arial, sans-serif";
        context.fillText(node.kicker.toUpperCase(), x + 30, y + 43);

        context.fillStyle = "#9eb0b8";
        context.font = "700 18px Arial, sans-serif";
        context.textAlign = "center";
        context.fillText(String(step), x + width - 42, y + 42);
        context.textAlign = "left";

        context.fillStyle = "#eef6f8";
        context.font = "700 32px Arial, sans-serif";
        wrapCanvasText(context, node.title, x + 30, y + 98, width - 60, 37, 2);

        context.fillStyle = "#9eb0b8";
        context.font = "400 20px Arial, sans-serif";
        wrapCanvasText(context, node.description, x + 30, y + 188, width - 60, 28, 4);

        context.fillStyle = "#123633";
        roundedRectangle(context, x + 30, y + 330, width - 60, 120, 12);
        context.fill();
        context.fillStyle = "#9eb0b8";
        context.font = "700 13px Arial, sans-serif";
        context.fillText("CONNECTED EXAMPLE", x + 48, y + 358);
        context.fillStyle = "#58d6c7";
        context.font = "700 17px Consolas, monospace";
        wrapCanvasText(context, node.example, x + 48, y + 390, width - 96, 23, 3);

        context.strokeStyle = "#29404d";
        context.beginPath();
        context.moveTo(x + 30, y + height - 48);
        context.lineTo(x + width - 30, y + height - 48);
        context.stroke();
        context.fillStyle = "#9eb0b8";
        context.font = "400 15px Arial, sans-serif";
        context.fillText("Computer term: " + node.term, x + 30, y + height - 19);
    }

    function createFlowCanvas(data) {
        var canvas = document.createElement("canvas");
        var context = canvas.getContext("2d");
        var width = 3200;
        var height = 2520;
        var cardWidth = 540;
        var cardHeight = 560;
        var positions = [
            [80, 760], [720, 760], [1360, 170], [2460, 170], [2460, 900],
            [2460, 1660], [1740, 1660], [1020, 1660], [300, 1660]
        ];
        var index;

        canvas.width = width;
        canvas.height = height;
        context.fillStyle = "#081015";
        context.fillRect(0, 0, width, height);

        context.fillStyle = "rgba(87, 117, 130, 0.35)";
        for (var gridX = 24; gridX < width; gridX += 48) {
            for (var gridY = 24; gridY < height; gridY += 48) {
                context.beginPath();
                context.arc(gridX, gridY, 2, 0, Math.PI * 2);
                context.fill();
            }
        }

        context.fillStyle = "#eef6f8";
        context.font = "700 52px Arial, sans-serif";
        context.fillText("How BIP-39 creates a mnemonic", 80, 82);
        context.fillStyle = "#9eb0b8";
        context.font = "400 22px Arial, sans-serif";
        context.fillText(data.wordCount + "-word connected example · Entropy is preserved while SHA-256 supplies only the checksum", 80, 128);
        context.fillStyle = "#58d6c7";
        context.font = "700 17px Arial, sans-serif";
        context.fillText("INPUT AND ENTROPY", 80, 710);
        context.fillText("CHECKSUM BRANCH", 1360, 140);
        context.fillText("ENCODING TO WORDS", 300, 1620);

        drawArrow(context, 620, 1040, 720, 1040);
        drawArrow(context, 1260, 850, 1360, 600);
        drawArrow(context, 1900, 450, 2460, 450);
        drawArrow(context, 2730, 730, 2730, 900);
        drawArrow(context, 1260, 1160, 2460, 1160);
        drawArrow(context, 2730, 1460, 2730, 1660);
        drawArrow(context, 2460, 1940, 2280, 1940);
        drawArrow(context, 1740, 1940, 1560, 1940);
        drawArrow(context, 1020, 1940, 840, 1940);

        for (index = 0; index < data.nodes.length; index += 1) {
            drawExportNode(context, data.nodes[index], index + 1, positions[index][0], positions[index][1], cardWidth, cardHeight, index === 8);
        }

        context.fillStyle = "#9eb0b8";
        context.font = "400 18px Arial, sans-serif";
        context.fillText("Educational demo only · Never use a phrase generated here to protect real funds.", 80, 2465);
        return canvas;
    }

    function downloadWebp() {
        var $button = $("#download-webp");
        var canvas = createFlowCanvas(currentFlowData);
        $button.data("original-label", "Download .webp").prop("disabled", true).text("Preparing…");
        canvas.toBlob(function (blob) {
            if (!blob || blob.type !== "image/webp") {
                $button.prop("disabled", false).text("Download .webp");
                $("#board-status").text("This browser cannot export WebP. Try a current version of Chrome, Edge, Firefox, or Safari.");
                return;
            }
            var downloadUrl = URL.createObjectURL(blob);
            var link = document.createElement("a");
            link.href = downloadUrl;
            link.download = "bip39-flowchart-" + currentFlowData.wordCount + "-words.webp";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(function () { URL.revokeObjectURL(downloadUrl); }, 1000);
            $button.prop("disabled", false);
            window.AppUi.showFeedback($button, "Downloaded");
            $("#board-status").text("Downloaded a 3200 × 2520 WebP technical flow chart with the current examples.");
        }, "image/webp", 0.92);
    }

    function bindBoardInteractions() {
        viewport.addEventListener("pointerdown", function (event) {
            if (event.button !== 0) {
                return;
            }
            isDragging = true;
            dragStartX = event.clientX;
            dragStartY = event.clientY;
            panStartX = panX;
            panStartY = panY;
            viewport.classList.add("is-dragging");
            viewport.setPointerCapture(event.pointerId);
        });

        viewport.addEventListener("pointermove", function (event) {
            if (!isDragging) {
                return;
            }
            panX = panStartX + event.clientX - dragStartX;
            panY = panStartY + event.clientY - dragStartY;
            updateBoard();
        });

        function stopDragging(event) {
            if (!isDragging) {
                return;
            }
            isDragging = false;
            viewport.classList.remove("is-dragging");
            if (viewport.hasPointerCapture(event.pointerId)) {
                viewport.releasePointerCapture(event.pointerId);
            }
        }

        viewport.addEventListener("pointerup", stopDragging);
        viewport.addEventListener("pointercancel", stopDragging);
        viewport.addEventListener("wheel", function (event) {
            event.preventDefault();
            var bounds = viewport.getBoundingClientRect();
            var direction = event.deltaY > 0 ? -0.09 : 0.09;
            zoomAt(event.clientX - bounds.left, event.clientY - bounds.top, scale + direction);
        }, { passive: false });
    }

    $(function () {
        viewport = document.getElementById("endless-board");
        world = document.getElementById("board-world");
        shell = document.getElementById("flow-board-shell");

        $("[data-flow-bits]").on("click", function () {
            renderFlow(parseInt($(this).data("flow-bits"), 10));
        });
        $("#zoom-in").on("click", function () { zoomFromCenter(0.12); });
        $("#zoom-out").on("click", function () { zoomFromCenter(-0.12); });
        $("#fit-flow").on("click", fitFlow);
        $("#reset-view").on("click", resetView);
        $("#download-webp").on("click", downloadWebp);
        $("#toggle-fullscreen").on("click", toggleFullscreen);
        document.addEventListener("fullscreenchange", updateFullscreenButton);
        document.addEventListener("webkitfullscreenchange", updateFullscreenButton);

        if (!shell.requestFullscreen && !shell.webkitRequestFullscreen) {
            $("#toggle-fullscreen").prop("disabled", true).text("Full Screen unavailable");
        }

        bindBoardInteractions();
        renderFlow(activeBitLength);
        window.requestAnimationFrame(resetView);
    });
}(window, jQuery));
