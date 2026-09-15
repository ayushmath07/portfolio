/* Ayushman Math — portfolio
   Part one below builds a TF-IDF index out of the page's own markup.
   Part two drives the UI. No dependencies, no network calls, nothing to build. */

(function () {
	"use strict";

	var STOP = {};
	"a an the and or of to in on for with by at from as is are was were be been being do does did done you your yours i me my we our us it its this that these those what which who whom how when where why whose can could would should will shall may might must have has had if then than so but not no any all some more most much many about into over under out up down there here using use also per via across every each other others their them he she they own".split(" ").forEach(function (w) { STOP[w] = 1; });

	/* A query rarely uses the resume's own words. These bridges are weighted at
	   half a direct term match, so they widen recall without hijacking a ranking. */
	var SYNONYMS = {
		faiss: ["vector", "embedding", "similarity", "index", "search"],
		vector: ["embedding", "faiss", "similarity", "index"],
		embedding: ["vector", "faiss", "transformer", "chunk"],
		semantic: ["similarity", "embedding", "retrieval", "vector"],
		search: ["retrieval", "query", "index", "similarity", "rank"],
		retrieval: ["search", "rank", "passage", "similarity"],
		nlp: ["language", "text", "transformer", "tfidf", "natural"],
		ml: ["learning", "machine", "model"],
		ai: ["learning", "machine", "model", "nlp"],
		secure: ["jwt", "bcrypt", "hashing", "role", "access", "control", "authentication"],
		security: ["jwt", "bcrypt", "hashing", "role", "access", "control"],
		auth: ["jwt", "bcrypt", "authentication", "role", "permission"],
		authentication: ["jwt", "bcrypt", "role", "permission", "access"],
		login: ["jwt", "authentication", "bcrypt", "password"],
		password: ["bcrypt", "hashing", "jwt"],
		jwt: ["authentication", "bcrypt", "role", "token"],
		rbac: ["role", "access", "control", "permission", "tier"],
		permission: ["role", "access", "control", "tier"],
		api: ["rest", "endpoint", "fastapi", "spring", "swagger"],
		rest: ["api", "endpoint", "spring", "fastapi"],
		endpoint: ["api", "rest", "swagger", "route"],
		backend: ["spring", "fastapi", "rest", "postgresql", "api"],
		database: ["postgresql", "mysql", "dbms", "entity", "sql"],
		sql: ["postgresql", "mysql", "database", "dbms"],
		postgres: ["postgresql", "entity", "database"],
		docker: ["container", "deploy", "huggingface", "image"],
		container: ["docker", "deploy", "huggingface"],
		deploy: ["render", "docker", "huggingface", "space", "host"],
		deployment: ["render", "docker", "huggingface", "space", "host"],
		hosting: ["render", "huggingface", "space", "cloud"],
		thread: ["socket", "worker", "pool", "scheduler", "tcp"],
		concurrency: ["thread", "worker", "pool", "scheduler"],
		socket: ["tcp", "thread", "scheduler", "client", "server"],
		scheduler: ["task", "thread", "robin", "worker", "dispatch"],
		scheduling: ["task", "thread", "robin", "worker", "dispatch"],
		distributed: ["socket", "thread", "scheduler", "task"],
		scraping: ["beautifulsoup", "posting", "portal", "pipeline"],
		scrape: ["beautifulsoup", "posting", "portal", "pipeline"],
		job: ["posting", "resume", "match", "rank", "portal"],
		resume: ["job", "match", "rank", "posting"],
		internship: ["landmine", "intern", "portal", "endpoint", "spring"],
		intern: ["landmine", "internship", "portal", "spring"],
		java: ["spring", "boot", "jwt", "nptel"],
		python: ["fastapi", "faiss", "scraping", "tfidf"],
		spring: ["boot", "java", "jwt", "entity"],
		fastapi: ["python", "api", "endpoint", "pdf"],
		huggingface: ["transformer", "space", "embedding", "model"],
		transformer: ["huggingface", "embedding", "sentence", "model"],
		cosine: ["similarity", "tfidf", "vector"],
		similarity: ["cosine", "tfidf", "vector", "semantic"],
		tfidf: ["cosine", "similarity", "vector", "rank"],
		pdf: ["document", "chunk", "passage", "upload"],
		chunk: ["passage", "document", "split", "text"],
		validation: ["dto", "exception", "error", "payload"],
		error: ["exception", "payload", "handling", "dto"],
		docs: ["swagger", "documentation", "endpoint"],
		documentation: ["swagger", "endpoint", "render"],
		swagger: ["documentation", "endpoint", "render"],
		education: ["bharati", "vidyapeeth", "btech", "cgpa", "coursework"],
		college: ["bharati", "vidyapeeth", "btech", "cgpa", "pune"],
		university: ["bharati", "vidyapeeth", "btech", "cgpa"],
		degree: ["btech", "computer", "science", "cgpa"],
		grade: ["cgpa", "percent", "nptel"],
		gpa: ["cgpa"],
		graduate: ["btech", "2027", "expect"],
		coursework: ["course", "algebra", "dbms", "learning"],
		dsa: ["algorithm", "structure", "leetcode", "nptel"],
		algorithm: ["structure", "leetcode", "graph", "tree"],
		leetcode: ["problem", "graph", "tree", "dynamic", "algorithm"],
		competitive: ["leetcode", "problem", "algorithm"],
		certification: ["nptel", "java", "course"],
		contact: ["email", "pune", "github", "linkedin", "call"],
		hemail: ["email", "pune", "github", "linkedin"],
		hire: ["internship", "role", "open", "email", "pune"],
		hiring: ["internship", "role", "open", "email"],
		location: ["pune", "india"],
		oop: ["object", "orient", "programming"],
		os: ["operating", "system"],
		networking: ["network", "tcp", "socket"],
		linux: ["git", "docker", "tool"]
	};

	function normalise(text) {
		return String(text)
			.toLowerCase()
			.replace(/c\+\+/g, "cpp")
			.replace(/tf-?idf/g, "tfidf")
			.replace(/b\.tech/g, "btech")
			.replace(/[\u2018\u2019]/g, "'")
			.replace(/[^a-z0-9'\s]/g, " ")
			.replace(/\s+/g, " ")
			.trim();
	}

	function stem(word) {
		var w = word;
		if (w.length < 4) return w;
		if (/ies$/.test(w)) w = w.slice(0, -3) + "y";
		else if (/sses$/.test(w)) w = w.slice(0, -2);
		else if (/[^aeious]s$/.test(w)) w = w.slice(0, -1);
		if (/ations?$/.test(w)) w = w.replace(/ations?$/, "ate");
		else if (/ing$/.test(w) && w.length > 5) w = w.slice(0, -3);
		else if (/ed$/.test(w) && w.length > 4) w = w.slice(0, -2);
		else if (/(ise|ize)$/.test(w) && w.length > 5) w = w.slice(0, -3);
		return w.length >= 3 ? w : word;
	}

	function tokenise(text) {
		var words = normalise(text).split(" ");
		var out = [];
		for (var i = 0; i < words.length; i++) {
			var w = words[i];
			if (!w || w.length < 2 || STOP[w]) continue;
			out.push(stem(w));
		}
		return out;
	}

	/* The index is the page. Edit the resume markup and the retriever follows. */
	var docs = [];
	var nodes = document.querySelectorAll("[data-passage]");
	for (var n = 0; n < nodes.length; n++) {
		var el = nodes[n];
		var block = el.closest("[data-section]");
		var entry = el.closest(".entry");
		var entryTitle = entry ? entry.querySelector(".entry__title") : null;
		var sectionName = block ? block.getAttribute("data-section-name") : "";
		docs.push({
			id: el.id,
			el: el,
			text: (el.textContent || "").replace(/\s+/g, " ").trim(),
			title: el.getAttribute("data-title") || "",
			where: entryTitle ? entryTitle.textContent.replace(/\s+/g, " ").trim() : sectionName,
			section: block ? block.getAttribute("data-section") : "",
			sectionName: sectionName
		});
	}

	var N = docs.length;

	docs.forEach(function (doc) {
		doc.tokens = tokenise(doc.text)
			.concat(tokenise(doc.title))
			.concat(tokenise(doc.title))
			.concat(tokenise(doc.where))
			.concat(tokenise(doc.sectionName));
	});

	var df = {};
	docs.forEach(function (doc) {
		var seen = {};
		doc.tokens.forEach(function (t) {
			if (seen[t]) return;
			seen[t] = 1;
			df[t] = (df[t] || 0) + 1;
		});
	});

	var idf = {};
	Object.keys(df).forEach(function (t) {
		idf[t] = Math.log((N + 1) / (df[t] + 1)) + 1;
	});

	docs.forEach(function (doc) {
		var counts = {};
		doc.tokens.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; });
		var vec = {};
		var norm = 0;
		Object.keys(counts).forEach(function (t) {
			var weight = (1 + Math.log(counts[t])) * (idf[t] || 0);
			vec[t] = weight;
			norm += weight * weight;
		});
		norm = Math.sqrt(norm) || 1;
		Object.keys(vec).forEach(function (t) { vec[t] = vec[t] / norm; });
		doc.vec = vec;
	});

	function rank(query) {
		var words = normalise(query).split(" ").filter(function (w) {
			return w.length > 1 && !STOP[w];
		});
		if (!words.length) return { hits: [], words: words };

		var terms = {};
		words.forEach(function (w) {
			var t = stem(w);
			terms[t] = 1;
			var syn = SYNONYMS[w] || SYNONYMS[t];
			if (!syn) return;
			syn.forEach(function (s) {
				var st = stem(s);
				if (!terms[st]) terms[st] = 0.5;
			});
		});

		var qvec = {};
		var norm = 0;
		Object.keys(terms).forEach(function (t) {
			var weight = terms[t] * (idf[t] || 0);
			if (!weight) return;
			qvec[t] = weight;
			norm += weight * weight;
		});
		norm = Math.sqrt(norm);
		if (!norm) return { hits: [], words: words };

		var keys = Object.keys(qvec);
		var hits = [];
		docs.forEach(function (doc) {
			var score = 0;
			for (var i = 0; i < keys.length; i++) {
				var v = doc.vec[keys[i]];
				if (v) score += (qvec[keys[i]] / norm) * v;
			}
			if (score > 0.045) hits.push({ doc: doc, score: score });
		});
		hits.sort(function (a, b) { return b.score - a.score; });
		return { hits: hits, words: words };
	}

	window.__resumeIndex = { docs: docs, rank: rank, size: N };
})();

/* Part two: the reading room. Typing ranks passages, marks them in the sheet,
   and moves the relevance bars in the contents rail. */

(function () {
	"use strict";

	var index = window.__resumeIndex;
	if (!index) return;

	var docs = index.docs;
	var N = index.size;

	var heroInput = document.getElementById("q");
	var barInput = document.getElementById("q2");
	var results = document.getElementById("results");
	var statusLine = document.getElementById("status");
	var barCount = document.getElementById("barCount");
	var instrument = document.getElementById("instrument");
	var bar = document.getElementById("bar");
	var sentinel = document.getElementById("sentinel");
	var chips = document.getElementById("chips");
	var indexMap = document.getElementById("indexMap");
	var ranking = document.querySelector(".ranking");
	var askForm = document.getElementById("askForm");
	var barForm = document.getElementById("barForm");
	var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

	var railFills = [];
	Array.prototype.forEach.call(document.querySelectorAll("[data-rail]"), function (link) {
		railFills.push({ key: link.getAttribute("data-rail"), fill: link.querySelector(".rail__fill") });
	});

	var marked = [];
	var topHit = null;
	var timer = null;

	function escapeHtml(text) {
		return String(text)
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;");
	}

	function probes(words) {
		var out = [];
		words.forEach(function (w) {
			var clean = w.replace(/[^a-z0-9]/gi, "");
			if (clean.length < 3) return;
			out.push(clean.slice(0, Math.max(4, Math.ceil(clean.length * 0.7))));
		});
		return out;
	}

	function highlight(text, words) {
		var safe = escapeHtml(text);
		var parts = probes(words);
		if (!parts.length) return safe;
		var re = new RegExp("\\b(" + parts.join("|") + ")[a-z0-9]*", "gi");
		return safe.replace(re, function (match) { return "<mark>" + match + "</mark>"; });
	}

	/* Split on sentence ends without lookbehind, so older Safari keeps working. */
	function sentencesOf(text) {
		var out = [];
		var buf = "";
		for (var i = 0; i < text.length; i++) {
			buf += text.charAt(i);
			var ends = /[.!?]/.test(text.charAt(i));
			if (ends && (i + 1 >= text.length || text.charAt(i + 1) === " ")) {
				out.push(buf.trim());
				buf = "";
			}
		}
		if (buf.trim()) out.push(buf.trim());
		return out;
	}

	function snippet(doc, words) {
		if (doc.text.length <= 170) return highlight(doc.text, words);
		var parts = sentencesOf(doc.text);
		var probeList = probes(words);
		var best = parts[0] || doc.text;
		var bestScore = -1;
		parts.forEach(function (sentence) {
			var low = sentence.toLowerCase();
			var score = 0;
			probeList.forEach(function (p) { if (low.indexOf(p) !== -1) score += 1; });
			if (score > bestScore) { bestScore = score; best = sentence; }
		});
		if (best.length > 190) best = best.slice(0, 184).replace(/\s+\S*$/, "") + "\u2026";
		return highlight(best, words);
	}

	function clearMarks() {
		marked.forEach(function (el) { el.removeAttribute("data-hit"); });
		marked = [];
	}

	function idle() {
		topHit = null;
		results.innerHTML = "";
		clearMarks();
		if (ranking) ranking.classList.remove("has-results");
		railFills.forEach(function (item) { if (item.fill) item.fill.style.width = "0"; });
		statusLine.innerHTML = "<b>" + N + " passages</b> indexed, waiting for a question.";
		barCount.textContent = N + " passages";
	}

	function run(question) {
		var q = (question || "").trim();
		if (!q) { idle(); return; }

		var out = index.rank(q);
		var all = out.hits;
		var shown = all.slice(0, 6);
		clearMarks();

		if (!shown.length) {
			topHit = null;
			results.innerHTML = "";
			if (ranking) ranking.classList.remove("has-results");
			railFills.forEach(function (item) { if (item.fill) item.fill.style.width = "0"; });
			statusLine.innerHTML = "No passage scored above 0.045. Try <b>faiss</b>, <b>Spring Boot</b>, <b>thread pools</b> or <b>CGPA</b>.";
			barCount.textContent = "no matches";
			return;
		}

		topHit = shown[0].doc.id;
		if (ranking) ranking.classList.add("has-results");
		var top = shown[0].score;

		var sectionTop = {};
		all.forEach(function (h) {
			if (!sectionTop[h.doc.section] || h.score > sectionTop[h.doc.section]) {
				sectionTop[h.doc.section] = h.score;
			}
		});
		railFills.forEach(function (item) {
			if (!item.fill) return;
			var score = sectionTop[item.key] || 0;
			item.fill.style.width = Math.round(Math.min(1, score / top) * 100) + "%";
		});

		results.innerHTML = shown.map(function (h) {
			var pct = Math.round(Math.min(1, h.score / top) * 100);
			var where = escapeHtml(h.doc.title || h.doc.where);
			return "<li><a class=\"hit\" href=\"#" + h.doc.id + "\" data-go=\"" + h.doc.id + "\">" +
				"<span class=\"hit__score\">" + h.score.toFixed(2) +
				"<span class=\"hit__meter\"><i style=\"width:" + pct + "%\"></i></span></span>" +
				"<div class=\"hit__body\"><div class=\"hit__where\">" + where +
				" <span>" + escapeHtml(h.doc.sectionName) + "</span></div>" +
				"<p class=\"hit__text\">" + snippet(h.doc, out.words) + "</p></div></a></li>";
		}).join("");

		shown.forEach(function (h) {
			h.doc.el.setAttribute("data-hit", "1");
			marked.push(h.doc.el);
		});

		statusLine.innerHTML = "<b>" + all.length + (all.length === 1 ? " passage" : " passages") +
			"</b> answer \u201c" + escapeHtml(q) + "\u201d. Top score " + top.toFixed(2) +
			", and Enter jumps to it in the resume.";
		barCount.textContent = all.length + (all.length === 1 ? " match" : " matches");
	}

	function goTo(id) {
		if (!id) return;
		var el = document.getElementById(id);
		if (!el) return;
		var y = el.getBoundingClientRect().top + window.pageYOffset - 84;
		if (window.scrollTo && !calm) window.scrollTo({ top: y, behavior: "smooth" });
		else window.scrollTo(0, y);
		el.classList.remove("is-flash");
		void el.offsetWidth;
		el.classList.add("is-flash");
		window.setTimeout(function () { el.classList.remove("is-flash"); }, 1200);
	}

	function onType(event) {
		var value = event.target.value;
		if (event.target === heroInput) barInput.value = value;
		else heroInput.value = value;
		window.clearTimeout(timer);
		timer = window.setTimeout(function () { run(value); }, 110);
	}

	function onSubmit(event) {
		event.preventDefault();
		var value = typed();
		if (!value) { heroInput.focus(); return; }
		window.clearTimeout(timer);
		run(value);
		goTo(topHit);
	}

	heroInput.addEventListener("input", onType);
	barInput.addEventListener("input", onType);
	askForm.addEventListener("submit", onSubmit);
	barForm.addEventListener("submit", onSubmit);

	chips.addEventListener("click", function (event) {
		var chip = event.target.closest(".chip");
		if (!chip) return;
		var q = chip.getAttribute("data-q");
		heroInput.value = q;
		barInput.value = q;
		window.clearTimeout(timer);
		run(q);
	});

	results.addEventListener("click", function (event) {
		var link = event.target.closest("[data-go]");
		if (!link) return;
		event.preventDefault();
		goTo(link.getAttribute("data-go"));
	});

	document.addEventListener("keydown", function (event) {
		var tag = (event.target.tagName || "").toLowerCase();
		var typing = tag === "input" || tag === "textarea";
		if (event.key === "/" && !typing) {
			event.preventDefault();
			(bar.classList.contains("is-up") ? barInput : heroInput).focus();
			return;
		}
		if (event.key === "Escape" && typing) {
			heroInput.value = "";
			barInput.value = "";
			window.clearTimeout(timer);
			idle();
		}
	});

	if (window.IntersectionObserver && sentinel) {
		new window.IntersectionObserver(function (entries) {
			bar.classList.toggle("is-up", !entries[0].isIntersecting);
		}, { rootMargin: "0px" }).observe(sentinel);
	}

	function buildIndexMap() {
		if (!indexMap) return;
		var order = [];
		var counts = {};
		docs.forEach(function (doc) {
			if (!(doc.sectionName in counts)) {
				counts[doc.sectionName] = 0;
				order.push(doc.sectionName);
			}
			counts[doc.sectionName] += 1;
		});
		indexMap.innerHTML = order.map(function (name) {
			return "<li><span>" + escapeHtml(name) + "</span><b>" + counts[name] + "</b></li>";
		}).join("");
	}

	function typed() {
		return (heroInput.value || barInput.value).trim();
	}

	/* One orchestrated load moment: the index counts itself up and the rule sweeps
	   once. If someone starts typing during it, their question wins immediately. */
	function boot() {
		instrument.classList.add("is-ready");
		buildIndexMap();
		if (calm || typed()) { run(typed()); return; }
		var shown = 0;
		var step = window.setInterval(function () {
			if (typed()) {
				window.clearInterval(step);
				run(typed());
				return;
			}
			shown += Math.max(1, Math.round(N / 14));
			if (shown >= N) {
				window.clearInterval(step);
				idle();
				return;
			}
			statusLine.innerHTML = "<b>" + shown + " passages</b> indexed";
		}, 42);
	}

	if (window.requestAnimationFrame) window.requestAnimationFrame(boot);
	else boot();
})();
