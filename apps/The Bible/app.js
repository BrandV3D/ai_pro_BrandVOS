(function () {
  const books = [
    ["Genesis",50],["Exodus",40],["Leviticus",27],["Numbers",36],["Deuteronomy",34],["Joshua",24],["Judges",21],["Ruth",4],["1 Samuel",31],["2 Samuel",24],["1 Kings",22],["2 Kings",25],["1 Chronicles",29],["2 Chronicles",36],["Ezra",10],["Nehemiah",13],["Esther",10],["Job",42],["Psalms",150],["Proverbs",31],["Ecclesiastes",12],["Song of Solomon",8],["Isaiah",66],["Jeremiah",52],["Lamentations",5],["Ezekiel",48],["Daniel",12],["Hosea",14],["Joel",3],["Amos",9],["Obadiah",1],["Jonah",4],["Micah",7],["Nahum",3],["Habakkuk",3],["Zephaniah",3],["Haggai",2],["Zechariah",14],["Malachi",4],["Matthew",28],["Mark",16],["Luke",24],["John",21],["Acts",28],["Romans",16],["1 Corinthians",16],["2 Corinthians",13],["Galatians",6],["Ephesians",6],["Philippians",4],["Colossians",4],["1 Thessalonians",5],["2 Thessalonians",3],["1 Timothy",6],["2 Timothy",4],["Titus",3],["Philemon",1],["Hebrews",13],["James",5],["1 Peter",5],["2 Peter",3],["1 John",5],["2 John",1],["3 John",1],["Jude",1],["Revelation",22]
  ];
  const samples = {
    "Genesis:1": [
      [1,"In the beginning God created the heaven and the earth."],
      [2,"And the earth was without form, and void; and darkness was upon the face of the deep."],
      [3,"And God said, Let there be light: and there was light."]
    ],
    "Psalm 23": [
      [1,"The Lord is my shepherd; I shall not want."],
      [2,"He maketh me to lie down in green pastures: he leadeth me beside the still waters."],
      [3,"He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake."]
    ],
    "John:3": [
      [16,"For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life."]
    ]
  };
  let imported = {};
  try { imported = JSON.parse(localStorage.getItem("aura-bible-import") || "{}"); } catch {}
  const bookSelect = document.getElementById("book");
  const chapterInput = document.getElementById("chapter");
  const searchInput = document.getElementById("search");
  books.forEach(([name]) => bookSelect.add(new Option(name, name)));
  function currentVerses() {
    const book = bookSelect.value;
    const chapter = Number(chapterInput.value) || 1;
    const key = `${book}:${chapter}`;
    const alternate = `${book.replace("Psalms","Psalm")} ${chapter}`;
    return imported[key] || imported[alternate] || samples[key] || samples[alternate] || [];
  }
  function escapeHtml(value) {
    const div = document.createElement("div");
    div.textContent = value;
    return div.innerHTML;
  }
  function render() {
    const book = bookSelect.value;
    const chapter = Math.max(1, Number(chapterInput.value) || 1);
    const chapters = books.find(([name]) => name === book)?.[1] || 1;
    chapterInput.max = String(chapters);
    chapterInput.value = String(Math.min(chapter, chapters));
    document.getElementById("reference").textContent = `${book} ${chapter}`;
    document.getElementById("chapter-title").textContent = book;
    const query = searchInput.value.trim().toLower();
    const verses = currentVerses().filter((item) => !query || String(item[1]).toLower().includes(query));
    const target = document.getElementById("verses");
    target.replaceChildren();
    if (!verses.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = query ? "No matching verses in this chapter." : "This chapter is not bundled. Import a public-domain KJV text or JSON file.";
      target.append(empty);
      return;
    }
    verses.forEach(([number,text]) => {
      const row = document.createElement("div");
      row.className = "verse";
      const sup = document.createElement("sup");
      sup.textContent = String(number);
      const body = document.createElement("span");
      body.innerHTML = query ? escapeHtml(String(text)).replace(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")})`, "ig"), "<mark>$1</mark>") : escapeHtml(String(text));
      row.append(sup, body);
      target.append(row);
    });
  }
  bookSelect.addEventListener("change", () => { chapterInput.value = "1"; render(); });
  chapterInput.addEventListener("change", render);
  searchInput.addEventListener("input", render);
  document.getElementById("prev").addEventListener("click", () => { chapterInput.value = String(Math.max(1, Number(chapterInput.value) - 1)); render(); });
  document.getElementById("next").addEventListener("click", () => { chapterInput.value = String(Number(chapterInput.value) + 1); render(); });
  document.getElementById("import").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const text = await file.text();
    try {
      const parsed = JSON.parse(text);
      imported = { ...imported, ...parsed };
    } catch {
      text.split(/\r?\n/).forEach((line) => {
        const match = /^(.+?)\s+(\d+):(\d+)\s+(.+)$/.exec(line.trim());
        if (match) {
          const key = `${match[1]}:${match[2]}`;
          imported[key] ||= [];
          imported[key].push([Number(match[3]), match[4]]);
        }
      });
    }
    localStorage.setItem("aura-bible-import", JSON.stringify(imported));
    render();
  });
  render();
})();
