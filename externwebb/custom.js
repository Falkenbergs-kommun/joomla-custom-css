/* Paus/spela-knapp för bakgrundsvideor (kommun.falkenberg.se, falkenbergsgymnasieskola.se)
 *
 * WCAG 2.2.2 (Pausa, stoppa, dölj): rörligt innehåll som startar automatiskt och pågår mer än
 * 5 sekunder ska gå att pausa. Gäller YOOthemes bakgrundsvideor (sektion/kolumn = <video uk-cover>)
 * och andra videor som spelar automatiskt i loop utan egna kontroller.
 *
 * - Knappen läggs först i videons behållare, så att den nås tidigt med tabb.
 * - Med "minska rörelse" (prefers-reduced-motion) startar videon pausad.
 * - UIkit startar om uk-cover-videor vid scroll/storleksändring. När besökaren har pausat
 *   blockeras därför play() på just den videon tills hen själv trycker på spela igen.
 *
 * Laddas automatiskt av YOOtheme som ~theme/js/custom.js (symlänk till joomla-custom-css/externwebb/;
 * gymnasieskolan/custom.js är en symlänk hit, så filen är gemensam). Stilen finns i respektive
 * sajts custom.css, blocket "PAUSKNAPP FÖR BAKGRUNDSVIDEO".
 */
(function () {
    'use strict';

    var TEXT_PAUSA = 'Pausa bakgrundsvideon';
    var TEXT_SPELA = 'Spela bakgrundsvideon';
    var IKON_PAUSA = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><rect x="5" y="4" width="3.5" height="12" rx="1"/><rect x="11.5" y="4" width="3.5" height="12" rx="1"/></svg>';
    var IKON_SPELA = '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M6 4.2v11.6a.8.8 0 0 0 1.2.7l9.3-5.8a.8.8 0 0 0 0-1.4L7.2 3.5A.8.8 0 0 0 6 4.2z"/></svg>';
    var nativePlay = HTMLMediaElement.prototype.play;
    var minskaRorelse = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function arBakgrundsvideo(video) {
        return video.hasAttribute('uk-cover') ||
            (video.loop && video.muted && !video.controls && (video.autoplay || video.hasAttribute('uk-video')));
    }

    function pausaAvBesokaren(video) {
        video.dataset.fbgPausad = '1';
        // Hindra UIkit från att starta om videon vid scroll/storleksändring.
        video.play = function () { return Promise.resolve(); };
        video.pause();
    }

    function spelaAvBesokaren(video) {
        delete video.dataset.fbgPausad;
        delete video.play; // tillbaka till HTMLMediaElement.prototype.play
        var p = nativePlay.call(video);
        if (p && p.catch) { p.catch(function () {}); }
    }

    function uppdatera(knapp, video) {
        var pausad = video.dataset.fbgPausad === '1';
        knapp.innerHTML = (pausad ? IKON_SPELA : IKON_PAUSA) +
            '<span class="uk-hidden-visually">' + (pausad ? TEXT_SPELA : TEXT_PAUSA) + '</span>';
        knapp.title = pausad ? TEXT_SPELA : TEXT_PAUSA;
    }

    function lagTillKnapp(video) {
        if (video.dataset.fbgKnapp || !arBakgrundsvideo(video)) { return; }
        video.dataset.fbgKnapp = '1';
        // Bakgrundsvideon är dekoration: den ska inte läsas upp som en namnlös video och inte kunna få fokus.
        video.setAttribute('aria-hidden', 'true');
        video.setAttribute('tabindex', '-1');

        var behallare = video.parentElement;
        if (window.getComputedStyle(behallare).position === 'static') {
            behallare.style.position = 'relative';
        }

        var knapp = document.createElement('button');
        knapp.type = 'button';
        knapp.className = 'fbg-videopaus';
        knapp.addEventListener('click', function () {
            if (video.dataset.fbgPausad === '1') { spelaAvBesokaren(video); } else { pausaAvBesokaren(video); }
            uppdatera(knapp, video);
        });

        if (minskaRorelse) { pausaAvBesokaren(video); }
        uppdatera(knapp, video);
        behallare.insertBefore(knapp, behallare.firstChild);
    }

    function start() {
        Array.prototype.forEach.call(document.querySelectorAll('video'), lagTillKnapp);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();

/* Radbrytning i e-postadresser: lägger en <wbr> före @, så att en lång adress i första hand bryts
 * som "fornamn.efternamn" / "@falkenberg.se" i stället för mitt i domänen. <wbr> är inget tecken,
 * så adressen blir oförändrad vid kopiering. Räcker inte det bryter CSS-regeln
 * a[href^="mailto:"] { overflow-wrap: anywhere } i custom.css var som helst.
 *
 * Joomlas e-postmaskering (<joomla-hidden-mail>) skapar länken först när dess script har körts,
 * och på nytt om elementet flyttas, därför en MutationObserver i stället för en engångskörning.
 */
(function () {
    'use strict';

    function brytForeSnabela(lank) {
        if (lank.querySelector('wbr')) { return; }
        var walker = document.createTreeWalker(lank, NodeFilter.SHOW_TEXT, null);
        var nod;
        while ((nod = walker.nextNode())) {
            var i = nod.nodeValue.indexOf('@');
            if (i > 0) {
                var resten = nod.splitText(i);
                nod.parentNode.insertBefore(document.createElement('wbr'), resten);
                return;
            }
        }
    }

    function behandla(rot) {
        if (rot.nodeType !== 1) { return; }
        if (rot.matches('a[href^="mailto:"]')) { brytForeSnabela(rot); }
        Array.prototype.forEach.call(rot.querySelectorAll('a[href^="mailto:"]'), brytForeSnabela);
    }

    function start() {
        behandla(document.body);
        new MutationObserver(function (andringar) {
            andringar.forEach(function (andring) {
                Array.prototype.forEach.call(andring.addedNodes, behandla);
            });
        }).observe(document.body, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();

/* Tillgänglighet: små rättningar av färdig HTML som temat och modulerna skriver ut (kommun.falkenberg.se).
 *
 * Allt här rättar namn, roller och tangentbordsbeteende utan att ändra utseendet. Varje del gör ingenting
 * om elementen den letar efter saknas, så filen är ofarlig på gymnasieskolans webbplats som delar den.
 * Inga beroenden: UIkit används bara genom de händelser det självt skickar (show, hide, afterFilter).
 *
 * 1. Öppen meny (WEB-26110273): sidan bakom menypanelen görs oåtkomlig (inert) medan panelen är öppen.
 * 2. Menyns undermenyer (WEB-26110297): UIkit namnger varje undermeny efter en dold länk vars text är
 *    ett slumpat id. Länken får menypunktens namn. Menypanelens nav heter Huvudmeny, brödsmulan
 *    Brödsmulor och sidhuvudets nav Sidhuvud (WEB-26110253).
 * 3. Listor med ikonlänk (WEB-26110276): pilen framför en listrad är en egen länk till samma adress
 *    som texten. Den tas ur tabbordningen och döljs för skärmläsare.
 * 4. Cookierutan (WEB-26110250): flyttas först i sidan så att den nås direkt med tabb, och får ett namn.
 * 5. Sökpanelen (WEB-26110219): Esc i sökfältet stänger panelen och lämnar tillbaka fokus till Sök-knappen.
 * 6. Filter (WEB-26110277): antalet träffar skrivs i en statusrad som skärmläsare läser upp.
 * 7. Chatten (WEB-26110220): blocket Fråga Falkis blir ett eget landmärke.
 * 8. Länkgruppen Hitta snabbt (WEB-26110286, WEB-26110257): länkarna blir en lista i en namngiven navigation.
 * 9. Söksidan (WEB-26110277): träfflistan och filtren är inte längre live-regioner, så att bara antalet läses upp.
 * 10. Sökförslag (WEB-26110260): instruktionen nämner inte piltangenter, som saknas på en telefon.
 * 11. Sidfotens sociala ikoner (WEB-26110240): ikonens namn visas som verktygstips vid hovring och fokus.
 * 12. Förloppsstaplar (WEB-26110254): stapeln på Pågående tester får namnet Fas och fasens namn som värde.
 * 13. Inbäddade filmer (WEB-26110263): tangentbordsgenvägarna i spelaren stängs inte av för nya filmer.
 */
(function () {
    'use strict';

    function alla(sel, rot) { return Array.prototype.slice.call((rot || document).querySelectorAll(sel)); }

    /* 1. Öppen meny */
    var MENYER = ['tm-dialog', 'tm-dialog-mobile'];
    var avstangda = [];

    function stangAvBakgrund(panel) {
        slappBakgrund();
        for (var nod = panel; nod && nod !== document.body; nod = nod.parentElement) {
            Array.prototype.forEach.call(nod.parentElement.children, function (syskon) {
                if (syskon === nod || syskon.inert || /^(SCRIPT|STYLE|TEMPLATE|LINK)$/.test(syskon.tagName)) { return; }
                syskon.inert = true;
                avstangda.push(syskon);
            });
        }
        var ruta = panel.querySelector('.uk-offcanvas-bar');
        if (ruta) { ruta.setAttribute('aria-modal', 'true'); }
    }

    function slappBakgrund() {
        avstangda.forEach(function (el) { el.inert = false; });
        avstangda = [];
    }

    document.addEventListener('show', function (e) {
        if (e.target && MENYER.indexOf(e.target.id) !== -1) { stangAvBakgrund(e.target); }
    });
    // hide kommer innan UIkit lämnar tillbaka fokus till menyknappen, som annars vore oåtkomlig.
    ['hide', 'hidden'].forEach(function (namn) {
        document.addEventListener(namn, function (e) {
            if (e.target && MENYER.indexOf(e.target.id) !== -1) { slappBakgrund(); }
        });
    });

    /* 2. Menyns namn */
    function namngeMeny() {
        MENYER.forEach(function (id) {
            var panel = document.getElementById(id);
            if (!panel) { return; }
            alla('button[id^="btn_"][title]', panel).forEach(function (knapp) {
                var lank = document.getElementById(knapp.id.slice(4));
                if (lank && panel.contains(lank) && !lank.hasAttribute('aria-label')) {
                    lank.setAttribute('aria-label', knapp.getAttribute('title'));
                }
            });
            alla('nav[aria-label="navigation"]', panel).forEach(function (nav) { nav.setAttribute('aria-label', 'Huvudmeny'); });
        });
        // Byggarens brödsmuleelement har namnet Breadcrumb hårdkodat i temat (ingen språknyckel), så det sätts här.
        alla('nav[aria-label="Breadcrumb"]').forEach(function (nav) { nav.setAttribute('aria-label', 'Brödsmulor'); });
        // Sidhuvudets nav (logotyp, Sök, Webbplatser, Meny) saknar namn i temats mall. Dator- och mobilsidhuvudet
        // visas aldrig samtidigt, så de kan heta likadant.
        alla('.tm-header nav.uk-navbar, .tm-header-mobile nav.uk-navbar').forEach(function (nav) {
            if (!nav.hasAttribute('aria-label') && !nav.hasAttribute('aria-labelledby')) { nav.setAttribute('aria-label', 'Sidhuvud'); }
        });
    }

    /* 3. Listor med ikonlänk */
    function doljIkonlankar(rot) {
        alla('li.el-item a', rot).forEach(function (lank) {
            if (lank.classList.contains('el-link') || lank.textContent.trim() || !lank.querySelector('.el-image[uk-icon]')) { return; }
            var rad = lank.closest('li.el-item');
            var text = rad && rad.querySelector('a.el-link');
            if (text && text.href === lank.href && text.textContent.trim()) {
                lank.setAttribute('tabindex', '-1');
                lank.setAttribute('aria-hidden', 'true');
            }
        });
    }

    /* 4. Cookierutan */
    function flyttaCookieruta() {
        var ruta = document.querySelector('.tm-consent');
        if (!ruta || ruta.dataset.fbgFlyttad) { return; }
        ruta.dataset.fbgFlyttad = '1';
        ruta.setAttribute('role', 'region');
        ruta.setAttribute('aria-label', 'Cookies');
        if (document.body.firstElementChild !== ruta) { document.body.insertBefore(ruta, document.body.firstChild); }
    }

    /* 5. Sökpanelen */
    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || !e.target || !e.target.matches || !e.target.matches('input[type="search"]')) { return; }
        var forslag = document.getElementById('search_autocomplete');
        if (forslag && forslag.offsetHeight > 0) { return; } // Esc stänger först förslagslistan
        var knapp = null;
        var drop = e.target.closest('.tm-header .uk-drop');
        var mobil = e.target.closest('#mobile_search');
        if (drop && drop.id) {
            // UIkit flyttar panelen till sidhuvudets rot; knappen pekar ut den med aria-controls.
            knapp = document.querySelector('.tm-header a[aria-controls="' + drop.id + '"][aria-expanded="true"]');
        } else if (mobil && !mobil.hidden) {
            knapp = document.querySelector('.tm-header-mobile [uk-toggle*="mobile_search"]');
        }
        if (knapp) {
            e.preventDefault();
            knapp.click();
            knapp.focus();
        }
    }, true); // i infångningsfasen: sökförslagens skript stoppar annars tangenten

    /* 6. Filter */
    function statusrad(efter) {
        var rad = efter.parentNode.querySelector(':scope > .fbg-filterstatus');
        if (!rad) {
            rad = document.createElement('p');
            rad.className = 'fbg-filterstatus uk-hidden-visually';
            rad.setAttribute('role', 'status');
            efter.parentNode.insertBefore(rad, efter.nextSibling);
        }
        return rad;
    }

    function synliga(kort) {
        return kort.filter(function (k) { return k.offsetParent !== null; }).length;
    }

    // UIkits filter (flikar ovanför ett rutnät), t.ex. Byggprojekt.
    document.addEventListener('afterFilter', function (e) {
        var filter = e.target;
        if (!filter || !filter.matches || !filter.matches('[uk-filter]')) { return; }
        var lista = filter.querySelector('.js-filter');
        var flikar = filter.querySelector('[uk-filter-control]');
        if (!lista || !flikar) { return; }
        alla('[uk-filter-control] > a', filter).forEach(function (a) {
            if (a.parentElement.classList.contains('uk-active')) { a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
        });
        var kort = Array.prototype.slice.call(lista.children);
        statusrad(flikar.parentElement).textContent = 'Visar ' + synliga(kort) + ' av ' + kort.length + '.';
    });

    // Sökfältet som filtrerar korten på samma sida (#filter-input, sidans eget skript döljer korten).
    function kopplaFilterfalt() {
        var falt = document.getElementById('filter-input');
        if (!falt || falt.dataset.fbgStatus) { return; }
        falt.dataset.fbgStatus = '1';
        var form = falt.closest('form') || falt;
        // Korten ligger i byggelementet närmast efter det som fältet står i (id av formen page#3 eller template-…#1).
        var lista = null;
        for (var nod = falt.closest('[id*="#"]'); nod && !lista; ) {
            nod = nod.nextElementSibling;
            if (nod && nod.querySelector('.el-item')) { lista = nod; }
        }
        // Annars filtrerar sidans skript korten i ett UIkit-filter (Lediga tomter); då delas statusraden med flikarna.
        var ukLista = lista ? null : document.querySelector('[uk-filter] .js-filter');
        if (!lista && !ukLista) { return; }
        var tid = null;
        falt.addEventListener('input', function () {
            clearTimeout(tid);
            tid = setTimeout(function () { // efter sidans eget skript, och inte för varje tangent
                var kort = lista ? alla('.el-item', lista) : Array.prototype.slice.call(ukLista.children);
                if (!kort.length) { return; }
                var n = synliga(kort);
                var rad = (ukLista && ukLista.closest('[uk-filter]').querySelector('.fbg-filterstatus')) || statusrad(form);
                rad.textContent = falt.value.trim() ? n + (n === 1 ? ' träff' : ' träffar') + ' av ' + kort.length + '.' : 'Visar alla ' + kort.length + '.';
            }, 400);
        });
    }

    /* 8. Länkgruppen Hitta snabbt */
    // Byggarens knappelement (klassen fbg-textknapp) skriver länkarna som lösa rutor. De får listans roller, så att
    // skärmläsare säger att det är en lista och hur många länkar den har. Står en kort etikett (Hitta snabbt:)
    // närmast före blir gruppen dessutom en navigation med etiketten som namn.
    function markLankgrupper() {
        alla('.fbg-textknapp').forEach(function (grupp, nr) {
            var rad = grupp.querySelector(':scope > .uk-grid');
            if (!rad || rad.hasAttribute('role')) { return; }
            var punkter = alla(':scope > .el-item', rad);
            if (punkter.length < 2 || punkter.length !== rad.children.length) { return; }
            rad.setAttribute('role', 'list');
            punkter.forEach(function (p) { p.setAttribute('role', 'listitem'); });
            // Etiketten står i elementet närmast före, eller i kolumnen bredvid när gruppen är ensam i sin kolumn.
            var etikett = grupp.previousElementSibling;
            if (!etikett && grupp.parentElement && grupp.parentElement.children.length === 1) { etikett = grupp.parentElement.previousElementSibling; }
            var text = etikett ? etikett.textContent.trim() : '';
            if (etikett && text && text.length <= 40 && !etikett.querySelector('a, button, input') && !grupp.hasAttribute('aria-label')) {
                if (!etikett.id) { etikett.id = 'fbg-lankgrupp-' + (nr + 1); }
                grupp.setAttribute('role', 'navigation');
                grupp.setAttribute('aria-labelledby', etikett.id);
            }
        });
    }

    /* 7. Chatten */
    function markChatt() {
        var chatt = document.getElementById('assistant');
        if (chatt && chatt.querySelector('#chat-container') && !chatt.hasAttribute('role')) {
            chatt.setAttribute('role', 'complementary');
            chatt.setAttribute('aria-label', 'Fråga Falkis');
        }
    }

    /* 9. Söksidan */
    // Cludos skript sätter aria-live på hela träfflistan och på filtren. Då kan en skärmläsare läsa upp alla träffar
    // efter varje sökning. Antalet träffar står redan i en egen statusrad (.search-result-count), och den räcker.
    function tystaTrafflista() {
        alla('#cludo-search-results .search-results, #cludo-search-results .search-filters').forEach(function (el) {
            el.removeAttribute('aria-live');
            new MutationObserver(function () {
                if (el.hasAttribute('aria-live')) { el.removeAttribute('aria-live'); }
            }).observe(el, { attributes: true, attributeFilter: ['aria-live'] });
        });
    }

    /* 10. Sökförslag */
    // Cludos svenska standardtext säger "Använd upp och ner pilar". Den byts i Cludos egen översättningstabell,
    // som läses varje gång förslagen visas. Finns inte tabellen (annan version, annan webbplats) händer ingenting.
    function bytForslagstext() {
        try {
            var sv = window.CludoSearch.translateProvider.translations.sv;
            if (sv && typeof sv.template_autocomplete_hint === 'string') {
                sv.template_autocomplete_hint = 'Sökförslag finns. Navigera upp eller ner för att gå igenom förslagen.';
                return true;
            }
        } catch (e) { /* Cludo är inte laddat */ }
        return false;
    }

    /* 11. Sidfotens sociala ikoner */
    function tipsPaIkoner() {
        alla('footer a.uk-icon-button[aria-label]').forEach(function (a) {
            var namn = a.getAttribute('aria-label');
            if (a.hasAttribute('uk-tooltip') || a.hasAttribute('title') || a.textContent.trim() || /[:;]/.test(namn)) { return; }
            a.setAttribute('uk-tooltip', namn);
        });
    }

    /* 12. Förloppsstaplar */
    // Elementet hd-progress (tredjepartstillägg) skriver <progress> utan namn, och värdet 60/100 säger ingenting.
    // Omslagets klass hette hd-progess (stavfel) till och med tilläggets uppdatering 2026-11-30, därefter hd-progress.
    // Fasens namn står i stycket närmast före stapeln. Stapeln får namnet Fas och fasens namn som värde, med
    // "fas N av 5" när namnet är en av de fem faserna som sidan beskriver. Avbruten och Implementerad läses som de står.
    var FASER = ['utforskar', 'hittar lösningar', 'testar', 'utvärderar', 'implementerar'];
    function namngeStaplar() {
        alla('.hd-progess progress, .hd-progress progress').forEach(function (stapel) {
            if (stapel.hasAttribute('aria-label') || stapel.hasAttribute('aria-labelledby')) { return; }
            var fore = stapel.previousElementSibling;
            var fas = fore && fore.tagName !== 'STYLE' ? fore.textContent.trim() : '';
            if (!fas) { return; }
            var nr = FASER.indexOf(fas.toLowerCase()) + 1;
            stapel.setAttribute('aria-label', 'Fas');
            stapel.setAttribute('aria-valuetext', nr ? fas + ', fas ' + nr + ' av ' + FASER.length : fas);
        });
    }

    /* 13. Inbäddade filmer */
    // Temat lägger disablekb=1 (YouTube) eller keyboard=0 (Vimeo) på filmens adress när redaktören inte har skrivit
    // controls i länken. Då fungerar inte mellanslag, piltangenter med flera i spelaren. Befintliga filmer rättades
    // i artiklarna 2026-11-30; det här tar hand om filmer som läggs in senare. Bakgrundsfilmer (uk-cover) lämnas.
    function slappGenvagar() {
        alla('iframe[src*="disablekb=1"], iframe[src*="keyboard=0"]').forEach(function (ram) {
            if (ram.hasAttribute('uk-cover') || ram.classList.contains('uk-cover') || ram.getAttribute('aria-hidden') === 'true') { return; }
            var adress;
            try { adress = new URL(ram.src); } catch (e) { return; }
            if (!/(^|\.)(youtube\.com|youtube-nocookie\.com|vimeo\.com)$/.test(adress.hostname) || adress.searchParams.get('background') === '1') { return; }
            adress.searchParams.delete('disablekb');
            adress.searchParams.delete('keyboard');
            ram.src = adress.toString();
        });
    }

    function start() {
        slappGenvagar();
        namngeStaplar();
        tystaTrafflista();
        tipsPaIkoner();
        if (!bytForslagstext()) { window.addEventListener('load', bytForslagstext); }
        namngeMeny();
        doljIkonlankar(document);
        flyttaCookieruta();
        kopplaFilterfalt();
        markChatt();
        markLankgrupper();
        // Cookierutan skapas av temats skript efter sidladdningen.
        new MutationObserver(function (andringar) {
            for (var i = 0; i < andringar.length; i++) {
                if (andringar[i].addedNodes.length) { flyttaCookieruta(); return; }
            }
        }).observe(document.body, { childList: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();

/* PDF-länkar: custom.css lägger "(PDF)" efter länktexten (WEB-26110292). Länkar vars text redan säger pdf, eller
   som saknar text (bildlänkar), märks här så att CSS-regeln hoppar över dem. */
(function () {
    'use strict';

    var URVAL = 'main a[href$=".pdf" i], main a[href*=".pdf?" i]';

    function mark(lank) {
        var text = lank.textContent.replace(/\s+/g, '');
        if (text === '' || /pdf/i.test(text)) { lank.setAttribute('data-pdf-i-text', ''); }
    }

    function start() {
        Array.prototype.forEach.call(document.querySelectorAll(URVAL), mark);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();

/* Tabeller: rubrikceller i tabellhuvudet (thead) som saknar scope får scope="col" (WEB-26110224). Artiklarnas egna
   tabeller och ledamotstabellen har attributet i källan; det här fångar YOOthemes tabellelement, som skrivs av temat,
   och tabeller som redaktörer lägger till senare. */
(function () {
    'use strict';

    function start() {
        Array.prototype.forEach.call(document.querySelectorAll('main thead th:not([scope])'), function (th) {
            th.setAttribute('scope', 'col');
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();

/* Formulär (RSForm): obligatoriska fält märks bara med en asterisk i ledtexten (WEB-26110239). Här läggs en rad överst
   i formuläret som förklarar tecknet. Raden skrivs bara när formuläret har minst ett obligatoriskt fält. Den ligger
   här och inte i formulärens layout, eftersom layouten skapas om varje gång formuläret sparas i administrationen. */
(function () {
    'use strict';

    function start() {
        Array.prototype.forEach.call(document.querySelectorAll('form .formContainer'), function (yta) {
            var form = yta.closest('form');
            if (!form.querySelector('.formRequired') || form.querySelector('.fbg-obligatoriskt')) { return; }
            var rad = document.createElement('p');
            rad.className = 'fbg-obligatoriskt';
            rad.textContent = 'Fält markerade med * måste fyllas i.';
            yta.parentNode.insertBefore(rad, yta);
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
