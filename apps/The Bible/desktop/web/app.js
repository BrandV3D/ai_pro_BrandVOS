const books = [
  ["GEN", "Genesis", "Old Testament", 50],
  ["EXO", "Exodus", "Old Testament", 40],
  ["LEV", "Leviticus", "Old Testament", 27],
  ["NUM", "Numbers", "Old Testament", 36],
  ["DEU", "Deuteronomy", "Old Testament", 34],
  ["JOS", "Joshua", "Old Testament", 24],
  ["JDG", "Judges", "Old Testament", 21],
  ["RUT", "Ruth", "Old Testament", 4],
  ["1SA", "1 Samuel", "Old Testament", 31],
  ["2SA", "2 Samuel", "Old Testament", 24],
  ["1KI", "1 Kings", "Old Testament", 22],
  ["2KI", "2 Kings", "Old Testament", 25],
  ["1CH", "1 Chronicles", "Old Testament", 29],
  ["2CH", "2 Chronicles", "Old Testament", 36],
  ["EZR", "Ezra", "Old Testament", 10],
  ["NEH", "Nehemiah", "Old Testament", 13],
  ["EST", "Esther", "Old Testament", 10],
  ["JOB", "Job", "Old Testament", 42],
  ["PSA", "Psalms", "Old Testament", 150],
  ["PRO", "Proverbs", "Old Testament", 31],
  ["ECC", "Ecclesiastes", "Old Testament", 12],
  ["SOL", "Song of Solomon", "Old Testament", 8],
  ["ISA", "Isaiah", "Old Testament", 66],
  ["JER", "Jeremiah", "Old Testament", 52],
  ["LAM", "Lamentations", "Old Testament", 5],
  ["EZE", "Ezekiel", "Old Testament", 48],
  ["DAN", "Daniel", "Old Testament", 12],
  ["HOS", "Hosea", "Old Testament", 14],
  ["JOE", "Joel", "Old Testament", 3],
  ["AMO", "Amos", "Old Testament", 9],
  ["OBA", "Obadiah", "Old Testament", 1],
  ["JON", "Jonah", "Old Testament", 4],
  ["MIC", "Micah", "Old Testament", 7],
  ["NAH", "Nahum", "Old Testament", 3],
  ["HAB", "Habakkuk", "Old Testament", 3],
  ["ZEP", "Zephaniah", "Old Testament", 3],
  ["HAG", "Haggai", "Old Testament", 2],
  ["ZEC", "Zechariah", "Old Testament", 14],
  ["MAL", "Malachi", "Old Testament", 4],
  ["MAT", "Matthew", "New Testament", 28],
  ["MAR", "Mark", "New Testament", 16],
  ["LUK", "Luke", "New Testament", 24],
  ["JOH", "John", "New Testament", 21],
  ["ACT", "Acts", "New Testament", 28],
  ["ROM", "Romans", "New Testament", 16],
  ["1CO", "1 Corinthians", "New Testament", 16],
  ["2CO", "2 Corinthians", "New Testament", 13],
  ["GAL", "Galatians", "New Testament", 6],
  ["EPH", "Ephesians", "New Testament", 6],
  ["PHI", "Philippians", "New Testament", 4],
  ["COL", "Colossians", "New Testament", 4],
  ["1TH", "1 Thessalonians", "New Testament", 5],
  ["2TH", "2 Thessalonians", "New Testament", 3],
  ["1TI", "1 Timothy", "New Testament", 6],
  ["2TI", "2 Timothy", "New Testament", 4],
  ["TIT", "Titus", "New Testament", 3],
  ["PHM", "Philemon", "New Testament", 1],
  ["HEB", "Hebrews", "New Testament", 13],
  ["JAM", "James", "New Testament", 5],
  ["1PE", "1 Peter", "New Testament", 5],
  ["2PE", "2 Peter", "New Testament", 3],
  ["1JO", "1 John", "New Testament", 5],
  ["2JO", "2 John", "New Testament", 1],
  ["3JO", "3 John", "New Testament", 1],
  ["JUD", "Jude", "New Testament", 1],
  ["REV", "Revelation", "New Testament", 22]
].map(([code, name, testament, chapters]) => ({ code, name, testament, chapters }));

const bookArt = {
  "GEN": {"image": "img/Bible_IMG/The%20Bible%20007.jpeg", "title": "The Creation", "alt": "Illustration of the Garden of Eden beneath a bright sky"},
  "EXO": {"image": "img/Bible_IMG/The%20Bible%20008.jpeg", "title": "The Exodus", "alt": "Illustration of Moses and the Israelites crossing the sea"},
  "MAR": {"image": "img/Bible_IMG/The%20Bible%20010.jpeg", "title": "The Resurrection", "alt": "Illustration of the Resurrection at dawn"},
  "LUK": {"image": "img/Bible_IMG/The%20Bible%20009.jpeg", "title": "The Nativity", "alt": "Illustration of the Nativity in a stable"},
  "LEV": {"image": "img/Books/03-LEV.svg", "title": "The Day of Atonement", "alt": "Illustration: The high priest lifts his hands before the altar of the tabernacle as smoke rises at sunset"},
  "NUM": {"image": "img/Books/04-NUM.svg", "title": "The Pillar of Fire", "alt": "Illustration: The tents of Israel camped in the wilderness at night around a pillar of fire"},
  "DEU": {"image": "img/Books/05-DEU.svg", "title": "The Promised Land in View", "alt": "Illustration: Moses on Mount Nebo looks out over the promised land at sunrise"},
  "JOS": {"image": "img/Books/06-JOS.svg", "title": "The Walls of Jericho", "alt": "Illustration: Trumpets sound and the walls of Jericho fall"},
  "JDG": {"image": "img/Books/07-JDG.svg", "title": "Gideon's Three Hundred", "alt": "Illustration: Gideon's men raise torches and trumpets above the enemy camp at night"},
  "RUT": {"image": "img/Books/08-RUT.svg", "title": "Ruth in the Fields", "alt": "Illustration: Ruth gleans wheat in the golden fields of Boaz near Bethlehem"},
  "1SA": {"image": "img/Books/09-1SA.svg", "title": "David and Goliath", "alt": "Illustration: Young David faces the giant Goliath with only a sling and a stone"},
  "2SA": {"image": "img/Books/10-2SA.svg", "title": "The Kingdom of David", "alt": "Illustration: King David, crowned and holding a harp, rejoices above Jerusalem at sunset"},
  "1KI": {"image": "img/Books/11-1KI.svg", "title": "Fire on Mount Carmel", "alt": "Illustration: Fire falls from heaven onto Elijah's altar on Mount Carmel"},
  "2KI": {"image": "img/Books/12-2KI.svg", "title": "The Chariot of Fire", "alt": "Illustration: Elisha watches as Elijah is carried into heaven by a chariot of fire"},
  "1CH": {"image": "img/Books/13-1CH.svg", "title": "The Ark Comes to Jerusalem", "alt": "Illustration: David dances before the Ark of the Covenant as it is carried to Jerusalem"},
  "2CH": {"image": "img/Books/14-2CH.svg", "title": "The Glory Fills the Temple", "alt": "Illustration: The glory of the Lord fills Solomon's Temple as the people bow"},
  "EZR": {"image": "img/Books/15-EZR.svg", "title": "Return and Rebuild", "alt": "Illustration: Ezra reads the Law to the returned exiles beside the new Temple foundation"},
  "NEH": {"image": "img/Books/16-NEH.svg", "title": "Rebuilding the Walls", "alt": "Illustration: The people rebuild the walls of Jerusalem under Nehemiah, working with a sword at hand"},
  "EST": {"image": "img/Books/17-EST.svg", "title": "For Such a Time as This", "alt": "Illustration: Queen Esther approaches the king's throne and he extends his golden sceptre"},
  "JOB": {"image": "img/Books/18-JOB.svg", "title": "Out of the Whirlwind", "alt": "Illustration: Job kneels on the ash heap as the Lord answers him out of the whirlwind"},
  "PSA": {"image": "img/Books/19-PSA.svg", "title": "The Lord Is My Shepherd", "alt": "Illustration: A shepherd with a harp leads his sheep beside still waters in green pastures"},
  "PRO": {"image": "img/Books/20-PRO.svg", "title": "The Way of Wisdom", "alt": "Illustration: Wisdom holds a lamp at the fork where the bright path of wisdom leaves the dark way"},
  "ECC": {"image": "img/Books/21-ECC.svg", "title": "A Time for Everything", "alt": "Illustration: One tree through the four seasons around an hourglass: to every thing there is a season"},
  "SOL": {"image": "img/Books/22-SOL.svg", "title": "My Beloved Is Mine", "alt": "Illustration: Two lovers meet in a vineyard among the lilies at golden hour"},
  "ISA": {"image": "img/Books/23-ISA.svg", "title": "The Peaceable Kingdom", "alt": "Illustration: The wolf, the lamb, the lion and the calf lie down together, and a little child leads them"},
  "JER": {"image": "img/Books/24-JER.svg", "title": "The Potter's House", "alt": "Illustration: A potter shapes clay on the wheel: as the clay is in the potter's hand, so are ye in mine"},
  "LAM": {"image": "img/Books/25-LAM.svg", "title": "How Doth the City Sit Solitary", "alt": "Illustration: A mourner weeps over the smoking ruins of Jerusalem"},
  "EZE": {"image": "img/Books/26-EZE.svg", "title": "The Valley of Dry Bones", "alt": "Illustration: Ezekiel prophesies over a valley of dry bones as they rise and live"},
  "DAN": {"image": "img/Books/27-DAN.svg", "title": "Daniel in the Lions' Den", "alt": "Illustration: Daniel kneels in prayer, unharmed among the lions while an angel shuts their mouths"},
  "HOS": {"image": "img/Books/28-HOS.svg", "title": "Love That Redeems", "alt": "Illustration: Hosea welcomes his wife home, a picture of God's faithful love for an unfaithful people"},
  "JOE": {"image": "img/Books/29-JOE.svg", "title": "The Day of the Locust", "alt": "Illustration: A swarm of locusts darkens the sky as the prophet calls the people to return to God"},
  "AMO": {"image": "img/Books/30-AMO.svg", "title": "The Plumb Line", "alt": "Illustration: The Lord sets a plumb line against a leaning wall: let justice roll down as waters"},
  "OBA": {"image": "img/Books/31-OBA.svg", "title": "The Fall of Proud Edom", "alt": "Illustration: The rock cities of Edom stand high like an eagle's nest, yet the Lord will bring them down"},
  "JON": {"image": "img/Books/32-JON.svg", "title": "Jonah and the Great Fish", "alt": "Illustration: A great fish rises from the stormy sea to swallow Jonah"},
  "MIC": {"image": "img/Books/33-MIC.svg", "title": "Swords into Plowshares", "alt": "Illustration: A smith beats a sword into a plowshare while a man rests under his own vine and fig tree"},
  "NAH": {"image": "img/Books/34-NAH.svg", "title": "The Fall of Nineveh", "alt": "Illustration: Floodwaters burst through the gates of Nineveh under a stormy sky"},
  "HAB": {"image": "img/Books/35-HAB.svg", "title": "The Watchman's Tower", "alt": "Illustration: Habakkuk stands upon his watchtower waiting for the vision: the just shall live by faith"},
  "ZEP": {"image": "img/Books/36-ZEP.svg", "title": "The Great Day of the Lord", "alt": "Illustration: A trumpet sounds over a darkened city on the day of the Lord"},
  "HAG": {"image": "img/Books/37-HAG.svg", "title": "Build the House", "alt": "Illustration: The returned exiles take up timber and stone to rebuild the Lord's house"},
  "ZEC": {"image": "img/Books/38-ZEC.svg", "title": "The Lampstand and the Olive Trees", "alt": "Illustration: A golden lampstand of seven lamps between two olive trees: not by might, but by my spirit"},
  "MAL": {"image": "img/Books/39-MAL.svg", "title": "The Sun of Righteousness", "alt": "Illustration: The Sun of Righteousness rises with healing in its wings as calves leap in the field"},
  "MAT": {"image": "img/Books/40-MAT.svg", "title": "The Sermon on the Mount", "alt": "Illustration: Jesus teaches the multitudes on the mountainside: blessed are the poor in spirit"},
  "JOH": {"image": "img/Books/43-JOH.svg", "title": "The Light of the World", "alt": "Illustration: A great light shines into the darkness: in him was life, and the life was the light of men"},
  "ACT": {"image": "img/Books/44-ACT.svg", "title": "The Day of Pentecost", "alt": "Illustration: Tongues of fire rest upon the apostles as the Holy Spirit fills the room"},
  "ROM": {"image": "img/Books/45-ROM.svg", "title": "Justified by Faith", "alt": "Illustration: Broken chains lie at the foot of the cross as a freed man lifts his hands at sunrise"},
  "1CO": {"image": "img/Books/46-1CO.svg", "title": "The Greatest Is Love", "alt": "Illustration: Many members joined as one body beneath a radiant heart: the greatest of these is charity"},
  "2CO": {"image": "img/Books/47-2CO.svg", "title": "Treasure in Earthen Vessels", "alt": "Illustration: Light pours from a cracked clay jar: the treasure of the gospel held in fragile vessels"},
  "GAL": {"image": "img/Books/48-GAL.svg", "title": "The Fruit of the Spirit", "alt": "Illustration: A tree bearing the nine fruit of the Spirit beside a broken yoke and a dove set free"},
  "EPH": {"image": "img/Books/49-EPH.svg", "title": "The Whole Armour of God", "alt": "Illustration: Helmet, breastplate, belt, shield, sword and shoes: the whole armour of God"},
  "PHI": {"image": "img/Books/50-PHI.svg", "title": "Rejoice in the Lord", "alt": "Illustration: Paul, chained in prison, writes a letter of joy in a beam of sunlight"},
  "COL": {"image": "img/Books/51-COL.svg", "title": "Christ Above All", "alt": "Illustration: A radiant crown at the centre of the cosmos: by him all things consist"},
  "1TH": {"image": "img/Books/52-1TH.svg", "title": "The Lord Shall Descend", "alt": "Illustration: The trumpet sounds and believers rise to meet the Lord in the clouds"},
  "2TH": {"image": "img/Books/53-2TH.svg", "title": "Stand Fast", "alt": "Illustration: A believer stands firm on the rock holding a torch through the storm"},
  "1TI": {"image": "img/Books/54-1TI.svg", "title": "Fight the Good Fight", "alt": "Illustration: Young Timothy teaches the church: fight the good fight of faith"},
  "2TI": {"image": "img/Books/55-2TI.svg", "title": "Finishing the Course", "alt": "Illustration: An aged runner nears the finish line where a crown of righteousness awaits"},
  "TIT": {"image": "img/Books/56-TIT.svg", "title": "Set in Order in Crete", "alt": "Illustration: Titus is left on the island of Crete to appoint elders in every city"},
  "PHM": {"image": "img/Books/57-PHM.svg", "title": "A Brother Beloved", "alt": "Illustration: Philemon embraces Onesimus at his door, received no longer as a slave but as a brother"},
  "HEB": {"image": "img/Books/58-HEB.svg", "title": "Through the Veil", "alt": "Illustration: The veil of the temple is torn and light pours from the most holy place"},
  "JAM": {"image": "img/Books/59-JAM.svg", "title": "Faith That Works", "alt": "Illustration: A man shares bread with a poor widow and her child: faith shown by works"},
  "1PE": {"image": "img/Books/60-1PE.svg", "title": "Living Stones", "alt": "Illustration: Believers as living stones built into a spiritual house upon the chief cornerstone"},
  "2PE": {"image": "img/Books/61-2PE.svg", "title": "Until the Day Star Arise", "alt": "Illustration: A lamp shines in a dark place as the morning star rises"},
  "1JO": {"image": "img/Books/62-1JO.svg", "title": "Walk in the Light", "alt": "Illustration: Two companions walk out of the darkness along a path into the light: God is light"},
  "2JO": {"image": "img/Books/63-2JO.svg", "title": "Truth and Love", "alt": "Illustration: A letter arrives at the lamp-lit door of the elect lady: walk in truth and love"},
  "3JO": {"image": "img/Books/64-3JO.svg", "title": "Fellow Helpers to the Truth", "alt": "Illustration: Gaius welcomes travelling brethren into his home at evening"},
  "JUD": {"image": "img/Books/65-JUD.svg", "title": "Kept from Falling", "alt": "Illustration: A traveller on a narrow mountain path is held by a hand of light: able to keep you from falling"},
  "REV": {"image": "img/Books/66-REV.svg", "title": "The New Jerusalem", "alt": "Illustration: The holy city, New Jerusalem, descends out of heaven, with the river of life flowing beneath"}
};

const chapterArt = {
  GEN: {
    22: {
      image: "img/BibleImages/Gemini_Generated_Image_2yw8pz2yw8pz2yw8%20(1).jpeg",
      title: "Abraham and Isaac",
      alt: "Abraham speaks with Isaac beneath a tree."
    }
  },
  EXO: {
    20: {
      image: "img/BibleImages/Gemini_Generated_Image_2yw8pz2yw8pz2yw8%20(3).jpeg",
      title: "Moses Receives the Law",
      alt: "Moses stands with the stone tablets among the people of Israel."
    }
  },
  DEU: {
    5: {
      image: "img/BibleImages/Gemini_Generated_Image_2yw8pz2yw8pz2yw8%20(3).jpeg",
      title: "The Commandments Repeated",
      alt: "Moses stands with the stone tablets among the people of Israel."
    }
  },
  JOS: {
    6: {
      image: "img/BibleImages/Gemini_Generated_Image_2yw8pz2yw8pz2yw8%20(2).jpeg",
      title: "Jericho",
      alt: "The people of Israel approach the fortified city of Jericho."
    }
  },
  "1KI": {
    2: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7.jpeg",
      title: "David's Charge to Solomon",
      alt: "David speaks with Solomon beneath an olive tree."
    }
  },
  EZR: {
    2: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(1).jpeg",
      title: "The Return to Jerusalem",
      alt: "Families travel together toward the walled city of Jerusalem."
    }
  },
  NEH: {
    4: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(5).jpeg",
      title: "Rebuilding Jerusalem's Walls",
      alt: "The people rebuild Jerusalem's walls while guards keep watch."
    }
  },
  "2SA": {
    6: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(3).jpeg",
      title: "The Ark Comes to Jerusalem",
      alt: "A procession carries the Ark of the Covenant toward Jerusalem."
    }
  },
  "1CH": {
    15: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(3).jpeg",
      title: "The Ark Comes to Jerusalem",
      alt: "A procession carries the Ark of the Covenant toward Jerusalem."
    }
  },
  MAT: {
    5: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(2).jpeg",
      title: "Jesus Teaches the Crowds",
      alt: "Jesus teaches a gathered crowd in a village."
    },
    13: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(4).jpeg",
      title: "Jesus Teaches by the Sea",
      alt: "Jesus teaches a crowd gathered beside the Sea of Galilee."
    },
    19: {
      image: "img/BibleImages/Gemini_Generated_Image_2yw8pz2yw8pz2yw8.jpeg",
      title: "Jesus Welcomes the Children",
      alt: "Jesus welcomes children and families in a village."
    }
  },
  MAR: {
    4: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(4).jpeg",
      title: "Jesus Teaches by the Sea",
      alt: "Jesus teaches a crowd gathered beside the Sea of Galilee."
    },
    10: {
      image: "img/BibleImages/Gemini_Generated_Image_2yw8pz2yw8pz2yw8.jpeg",
      title: "Jesus Welcomes the Children",
      alt: "Jesus welcomes children and families in a village."
    }
  },
  LUK: {
    6: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(2).jpeg",
      title: "Jesus Teaches the Crowds",
      alt: "Jesus teaches a gathered crowd in a village."
    },
    8: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(4).jpeg",
      title: "Jesus Teaches by the Sea",
      alt: "Jesus teaches a crowd gathered beside the Sea of Galilee."
    },
    18: {
      image: "img/BibleImages/Gemini_Generated_Image_2yw8pz2yw8pz2yw8.jpeg",
      title: "Jesus Welcomes the Children",
      alt: "Jesus welcomes children and families in a village."
    }
  },
  JOH: {
    6: {
      image: "img/BibleImages/Gemini_Generated_Image_h7g7urh7g7urh7g7%20(4).jpeg",
      title: "Jesus Teaches by the Sea",
      alt: "Jesus teaches a crowd gathered beside the Sea of Galilee."
    }
  }
};

const booksByCode = new Map(books.map((book) => [book.code, book]));
const booksByTestament = {
  "Old Testament": books.filter((book) => book.testament === "Old Testament"),
  "New Testament": books.filter((book) => book.testament === "New Testament")
};
const bookList = document.querySelector("#book-list");
const bookSearch = document.querySelector("#book-search");
const passageSearch = document.querySelector("#passage-search");
const chapterSelect = document.querySelector("#chapter-select");
const versesElement = document.querySelector("#verses");
const readerContent = document.querySelector("#reader-content");
const loadingMessage = document.querySelector("#loading-message");
const loadErrorMessage = document.querySelector("#unavailable-message");
const bookmarkButton = document.querySelector("#bookmark-button");
const bookmarkStorageKey = "bible-reader-bookmark";
const expectedVerseCount = 31102;
const workspace = document.querySelector(".workspace");
const illustrationGallery = document.querySelector("#illustration-gallery");
const illustrationsNavButton = document.querySelector("#illustrations-nav-button");
const artworkList = document.querySelector("#artwork-list");
const galleryGrid = document.querySelector("#gallery-grid");
let artworkCards = [];
const artworkDialog = document.querySelector("#artwork-dialog");
let bible = null;
let activeTestament = "Old Testament";
let activeBook = books[0];
let activeChapter = 1;
let activeVerse = null;
let activeArtworkIndex = 0;

function showReaderView() {
  workspace.classList.remove("is-gallery");
  illustrationGallery.hidden = true;
  illustrationsNavButton.classList.remove("is-active");
  updateNavigation();
}

function showIllustrationGallery() {
  workspace.classList.add("is-gallery");
  illustrationGallery.hidden = false;
  illustrationsNavButton.classList.add("is-active");
  document.querySelectorAll(".nav-button[data-testament]").forEach((button) => {
    button.classList.remove("is-active");
  });
}

function artFor(book, chapter = null) {
  return chapterArt[book.code]?.[chapter] || bookArt[book.code];
}

function createArtCard(book, className) {
  const art = artFor(book);
  const card = document.createElement("button");
  card.className = className;
  card.type = "button";
  const image = document.createElement("img");
  image.src = art.image;
  image.alt = className === "gallery-item" ? art.alt : "";
  image.loading = "lazy";
  image.decoding = "async";
  const label = document.createElement("span");
  const bookName = document.createElement("small");
  bookName.textContent = book.name.toUpperCase();
  const title = document.createElement("strong");
  title.textContent = art.title;
  label.append(bookName, title);
  card.append(image, label);
  return card;
}

function renderArtwork() {
  artworkList.replaceChildren();
  galleryGrid.replaceChildren();
  artworkCards = books.map((book, index) => {
    const card = createArtCard(book, "artwork-card");
    card.addEventListener("click", () => {
      if (bible) {
        showReaderView();
        navigate(() => {
          if (versionHasBook(book)) {
            selectBook(book);
          } else {
            setVersion("kjv", { preferBook: book });
          }
        });
      } else {
        selectArtwork(index);
      }
    });
    artworkList.append(card);

    const galleryCard = createArtCard(book, "gallery-item");
    galleryCard.addEventListener("click", () => showFullArtwork(index));
    galleryGrid.append(galleryCard);
    return card;
  });
}

function selectArtwork(index, { scroll = true } = {}) {
  activeArtworkIndex = index;
  const book = books[index];
  const chapter = book.code === activeBook.code ? activeChapter : null;
  const art = artFor(book, chapter);
  artworkCards.forEach((item, itemIndex) => {
    item.classList.toggle("is-selected", itemIndex === index);
    if (itemIndex === index) {
      item.setAttribute("aria-current", "true");
    } else {
      item.removeAttribute("aria-current");
    }
  });
  if (scroll && artworkCards[index]) {
    artworkCards[index].scrollIntoView({ block: "nearest" });
  }
  document.querySelector("#feature-image").src = art.image;
  document.querySelector("#feature-image").alt = art.alt;
  document.querySelector("#feature-caption").textContent = art.title;
  document.querySelector("#feature-context").textContent = `${book.name.toUpperCase()} · ILLUSTRATION SEPARATE FROM SCRIPTURE`;
}

function showFullArtwork(index) {
  selectArtwork(index);
  const book = books[index];
  const chapter = book.code === activeBook.code ? activeChapter : null;
  const art = artFor(book, chapter);
  document.querySelector("#full-art-title").textContent = `${art.title} · ${book.name}`;
  document.querySelector("#full-art-image").src = art.image;
  document.querySelector("#full-art-image").alt = art.alt;
  document.querySelector("#artwork-position").textContent = `${index + 1} of ${books.length}`;
  document.querySelector("#open-original-art").href = art.image;
  if (!artworkDialog.open) {
    artworkDialog.showModal();
  }
}

function parseVerseFile(source) {
  const parsed = new Map(books.map((book) => [
    book.code,
    Array.from({ length: book.chapters }, () => [])
  ]));
  let verseCount = 0;

  for (const [index, line] of source.split(/\r?\n/).entries()) {
    if (!line) {
      continue;
    }

    const match = /^([A-Z0-9]+) (\d+):(\d+) (.+)$/.exec(line);
    if (!match) {
      throw new Error(`Invalid verse data on line ${index + 1}.`);
    }

    const [, code, chapterText, verseText, rawContent] = match;
    const book = booksByCode.get(code);
    if (!book) {
      continue;
    }

    const chapterNumber = Number(chapterText);
    const verseNumber = Number(verseText);
    if (chapterNumber < 1 || chapterNumber > book.chapters) {
      throw new Error(`Unexpected chapter ${chapterNumber} in ${book.name}.`);
    }

    const verses = parsed.get(code)[chapterNumber - 1];
    if (verseNumber !== verses.length + 1) {
      throw new Error(`Missing or out-of-order verse at ${book.name} ${chapterNumber}:${verseNumber}.`);
    }

    verses.push(rawContent.replace(/^¶\s*/, ""));
    verseCount += 1;
  }

  for (const book of books) {
    const chapters = parsed.get(book.code);
    const missingChapter = chapters.findIndex((verses) => verses.length === 0);
    if (missingChapter !== -1) {
      throw new Error(`Missing ${book.name} ${missingChapter + 1}.`);
    }
  }

  if (verseCount !== expectedVerseCount) {
    throw new Error(`Expected ${expectedVerseCount.toLocaleString()} verses but found ${verseCount.toLocaleString()}.`);
  }

  return parsed;
}

const editionSelect = document.querySelector("#edition");
const chapterPicker = document.querySelector(".chapter-picker");
const versionStorageKey = "bible-reader-version";
const fallbackVersion = {
  id: "kjv",
  name: "King James Bible",
  about: "The complete King James Version (1769 standard text).",
  kind: "books",
  books: books.map((book) => ({ code: book.code, label: book.name }))
};
let versions = [fallbackVersion];
let activeVersion = fallbackVersion;
let activeSectionIndex = 0;

function isCollection() {
  return activeVersion.kind === "collection";
}

function versionBooks(testament = null) {
  return activeVersion.books
    .map((entry) => ({ ...booksByCode.get(entry.code), label: entry.label }))
    .filter((book) => !testament || book.testament === testament);
}

function bookLabel(book) {
  const entry = activeVersion.books?.find((item) => item.code === book.code);
  return entry ? entry.label : book.name;
}

function versionHasBook(book) {
  return !isCollection() && activeVersion.books.some((entry) => entry.code === book.code);
}

function updateNavigation() {
  const testaments = isCollection() ? [] : [...new Set(versionBooks().map((book) => book.testament))];
  document.querySelectorAll(".nav-button[data-testament]").forEach((button) => {
    button.hidden = !testaments.includes(button.dataset.testament);
    button.classList.toggle("is-active", !isCollection() && button.dataset.testament === activeTestament && !workspace.classList.contains("is-gallery"));
  });
  document.querySelector("#library-title").textContent = isCollection() ? "Choose a reading" : "Choose a book";
  document.querySelector(".book-search-label").textContent = isCollection() ? "Find a reading" : "Find a book";
  document.querySelector("#testament-label").textContent = isCollection()
    ? activeVersion.name
    : (testaments.length > 1 ? `${activeVersion.name} · ${activeTestament}` : activeVersion.name);
  chapterPicker.hidden = isCollection();
  passageSearch.placeholder = isCollection() ? "Find in reading" : "Find in chapter";
}

function makeListButton(text, isCurrent, onClick) {
  const button = document.createElement("button");
  button.className = "book-button";
  button.type = "button";
  button.disabled = !bible;
  if (isCurrent) {
    button.setAttribute("aria-current", "page");
  }
  button.textContent = text;
  button.addEventListener("click", onClick);
  return button;
}

function renderBooks(filter = "") {
  const normalizedFilter = filter.trim().toLowerCase();
  bookList.replaceChildren();
  let shown = 0;

  if (isCollection()) {
    activeVersion.sections.forEach((section, index) => {
      const haystack = `${section.title} ${section.passages.map((p) => p.label).join(" ")}`.toLowerCase();
      if (normalizedFilter && !haystack.includes(normalizedFilter)) {
        return;
      }
      const button = makeListButton(section.title, index === activeSectionIndex, () => navigate(() => selectSection(index)));
      button.classList.add("is-wide");
      bookList.append(button);
      shown += 1;
    });
  } else {
    const visibleBooks = versionBooks(activeTestament);
    const groups = activeVersion.groups
      ? activeVersion.groups.map((group) => ({ title: group.title, codes: group.books }))
      : [{ title: null, codes: visibleBooks.map((book) => book.code) }];
    for (const group of groups) {
      const groupBooks = visibleBooks.filter((book) => group.codes.includes(book.code)
        && `${book.label} ${book.name}`.toLowerCase().includes(normalizedFilter));
      if (!groupBooks.length) {
        continue;
      }
      if (group.title) {
        const heading = document.createElement("p");
        heading.className = "book-group-heading";
        heading.textContent = group.title;
        bookList.append(heading);
      }
      for (const book of groupBooks) {
        bookList.append(makeListButton(book.label, book.code === activeBook.code, () => navigate(() => selectBook(book))));
        shown += 1;
      }
    }
  }

  if (!shown) {
    const empty = document.createElement("p");
    empty.className = "empty-search";
    empty.textContent = isCollection() ? "No readings match your search." : "No books match your search.";
    bookList.append(empty);
  }
}

function currentReference() {
  if (isCollection()) {
    return `${activeVersion.id}|${activeSectionIndex}${activeVerse ? `|${activeVerse}` : ""}`;
  }
  return `${activeVersion.id}|${activeBook.code} ${activeChapter}${activeVerse ? `:${activeVerse}` : ""}`;
}

function updateBookmark() {
  const saved = localStorage.getItem(bookmarkStorageKey) === currentReference();
  bookmarkButton.setAttribute("aria-pressed", String(saved));
  document.querySelector("#bookmark-label").textContent = saved ? "Place saved" : "Save place";
  bookmarkButton.querySelector("[aria-hidden='true']").textContent = saved ? "★" : "☆";
}

function renderChapterSelector() {
  chapterSelect.replaceChildren();
  for (let chapter = 1; chapter <= activeBook.chapters; chapter += 1) {
    const option = document.createElement("option");
    option.value = String(chapter);
    option.textContent = String(chapter);
    chapterSelect.append(option);
  }
  chapterSelect.value = String(activeChapter);
}

function makeVerseRow(numberText, text, key) {
  const row = document.createElement("button");
  row.className = "verse";
  row.type = "button";
  row.setAttribute("aria-pressed", String(activeVerse === key));
  row.dataset.key = String(key);
  row.classList.toggle("is-reading", readingKey !== null && String(readingKey) === String(key));
  const number = document.createElement("span");
  number.className = "verse-number";
  number.textContent = numberText;
  const content = document.createElement("span");
  content.className = "verse-text";
  content.textContent = text;
  row.append(number, content);
  row.addEventListener("click", () => {
    if (narrator.state !== "stopped") {
      activeVerse = key;
      renderVerses(passageSearch.value);
      updateBookmark();
      narrator.playFrom(key);
      return;
    }
    activeVerse = activeVerse === key ? null : key;
    renderVerses(passageSearch.value);
    updateBookmark();
  });
  return row;
}

function sectionVerses(section) {
  const items = [];
  for (const passage of section.passages) {
    const chapters = bible.get(passage.code);
    const [fromChapter, fromVerse] = passage.from;
    const [toChapter, toVerse] = passage.to;
    const verses = [];
    for (let chapter = fromChapter; chapter <= toChapter; chapter += 1) {
      chapters[chapter - 1].forEach((text, index) => {
        const verse = index + 1;
        if ((chapter === fromChapter && verse < fromVerse) || (chapter === toChapter && verse > toVerse)) {
          return;
        }
        verses.push({ chapter, verse, text });
      });
    }
    items.push({ passage, verses });
  }
  return items;
}

function renderVerses(filter = "") {
  if (!bible) {
    return;
  }

  const normalizedFilter = filter.trim().toLowerCase();
  versesElement.replaceChildren();
  versesElement.classList.toggle("is-collection", isCollection());
  let visibleCount = 0;
  let totalCount = 0;
  const matches = (text, number) => !normalizedFilter || text.toLowerCase().includes(normalizedFilter) || number.includes(normalizedFilter);

  if (isCollection()) {
    const section = activeVersion.sections[activeSectionIndex];
    for (const { passage, verses } of sectionVerses(section)) {
      totalCount += verses.length;
      const visible = verses.filter((item) => matches(item.text, `${item.chapter}:${item.verse}`));
      if (!visible.length) {
        continue;
      }
      const heading = document.createElement("h3");
      heading.className = "passage-heading";
      heading.textContent = passage.label;
      versesElement.append(heading);
      for (const item of visible) {
        const key = `${passage.code} ${item.chapter}:${item.verse}`;
        versesElement.append(makeVerseRow(`${item.chapter}:${item.verse}`, item.text, key));
        visibleCount += 1;
      }
    }
    if (section.note) {
      const note = document.createElement("p");
      note.className = "passage-note";
      note.textContent = section.note;
      versesElement.append(note);
    }
  } else {
    const chapterVerses = bible.get(activeBook.code)[activeChapter - 1];
    totalCount = chapterVerses.length;
    chapterVerses.forEach((text, index) => {
      const verseNumber = index + 1;
      if (!matches(text, String(verseNumber))) {
        return;
      }
      versesElement.append(makeVerseRow(String(verseNumber), text, verseNumber));
      visibleCount += 1;
    });
  }

  if (!visibleCount) {
    const empty = document.createElement("p");
    empty.className = "empty-search";
    empty.textContent = isCollection() ? "No verses in this reading match your search." : "No verses in this chapter match your search.";
    versesElement.append(empty);
  }

  document.querySelector("#verse-count").textContent = `${visibleCount} of ${totalCount} verses`;
}

function renderCurrentChapter() {
  activeVerse = null;
  const label = bookLabel(activeBook);
  document.querySelector("#chapter-kicker").textContent = `${activeBook.name.toUpperCase()} · ${activeBook.code === "PSA" ? "PSALM" : "CHAPTER"} ${activeChapter}`;
  document.querySelector("#reader-title").textContent = label;
  document.querySelector("#reader-subtitle").textContent = `${activeBook.code === "PSA" ? "Psalm" : "Chapter"} ${activeChapter} · ${activeVersion.name}`;
  document.querySelector("#scripture-title").textContent = `${activeBook.name} ${activeChapter}`;
  document.querySelector("#reader-status").textContent = `READING ROOM · ${activeVersion.name.toUpperCase()}`;
  document.querySelector(".excerpt-notice").textContent = "King James Version · standardized 1769 text";
  chapterSelect.value = String(activeChapter);
  passageSearch.value = "";
  renderVerses();
  updateBookmark();
}

function selectSection(index) {
  if (!bible) {
    return;
  }
  activeSectionIndex = index;
  activeVerse = null;
  const section = activeVersion.sections[index];
  const passages = section.passages.map((p) => p.label).join(" · ");
  document.querySelector("#chapter-kicker").textContent = `${activeVersion.name.toUpperCase()} · ${index + 1} OF ${activeVersion.sections.length}`;
  document.querySelector("#reader-title").textContent = section.title;
  document.querySelector("#reader-subtitle").textContent = passages;
  document.querySelector("#scripture-title").textContent = section.title;
  document.querySelector("#reader-status").textContent = `READING ROOM · ${activeVersion.name.toUpperCase()}`;
  document.querySelector(".excerpt-notice").textContent = `${activeVersion.about} King James Version text.`;
  passageSearch.value = "";
  renderBooks(bookSearch.value);
  renderVerses();
  updateBookmark();
  const artBook = booksByCode.get(section.art || section.passages[0].code);
  selectArtwork(books.indexOf(artBook));
  readerContent.scrollTop = 0;
}

function selectBook(book) {
  if (!bible) {
    return;
  }

  activeBook = booksByCode.get(book.code);
  activeTestament = activeBook.testament;
  activeChapter = 1;
  updateNavigation();
  renderBooks(bookSearch.value);
  renderChapterSelector();
  renderCurrentChapter();
  selectArtwork(books.indexOf(activeBook));
}

function selectTestament(testament) {
  showReaderView();
  activeTestament = testament;
  updateNavigation();
  const candidates = versionBooks(activeTestament);
  const nextBook = candidates.find((book) => book.code === activeBook.code) || candidates[0];
  if (bible && nextBook) {
    selectBook(nextBook);
  } else {
    renderBooks(bookSearch.value);
  }
}

function setVersion(id, { preferBook = null } = {}) {
  activeVersion = versions.find((version) => version.id === id) || versions[0];
  editionSelect.value = activeVersion.id;
  localStorage.setItem(versionStorageKey, activeVersion.id);
  bookSearch.value = "";
  if (isCollection()) {
    activeSectionIndex = 0;
    updateNavigation();
    selectSection(0);
    return;
  }
  const all = versionBooks();
  const wanted = preferBook || activeBook;
  const nextBook = all.find((book) => book.code === wanted.code) || all[0];
  activeTestament = nextBook.testament;
  selectBook(nextBook);
}

function renderEditionOptions() {
  editionSelect.replaceChildren();
  const groups = [
    ["Bibles", versions.filter((v) => v.kind === "books")],
    ["Collections", versions.filter((v) => v.kind === "collection")]
  ];
  for (const [title, list] of groups) {
    if (!list.length) {
      continue;
    }
    const group = document.createElement("optgroup");
    group.label = title;
    for (const version of list) {
      const option = document.createElement("option");
      option.value = version.id;
      option.textContent = version.name;
      option.title = version.about;
      group.append(option);
    }
    editionSelect.append(group);
  }
  editionSelect.value = activeVersion.id;
}

async function loadVersions() {
  try {
    const response = await fetch("data/versions.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const loaded = await response.json();
    if (Array.isArray(loaded) && loaded.length) {
      versions = loaded;
    }
  } catch (error) {
    console.warn("Bible versions could not be loaded; showing the King James Bible only.", error);
  }
  renderEditionOptions();
}

async function loadBibleText() {
  loadingMessage.hidden = false;
  loadErrorMessage.hidden = true;
  readerContent.hidden = true;
  try {
    const [response] = await Promise.all([fetch("data/kjv_vpl.txt"), loadVersions()]);
    if (!response.ok) {
      throw new Error(`Could not load data/kjv_vpl.txt (HTTP ${response.status}).`);
    }
    bible = parseVerseFile(await response.text());
    loadingMessage.hidden = true;
    readerContent.hidden = false;
    setVersion(localStorage.getItem(versionStorageKey) || "kjv");
  } catch (error) {
    loadingMessage.hidden = true;
    loadErrorMessage.hidden = false;
    document.querySelector("#load-error-detail").textContent = error instanceof Error ? error.message : String(error);
    console.error("Bible text failed validation or could not be loaded.", error);
  }
}

editionSelect.addEventListener("change", () => {
  showReaderView();
  navigate(() => setVersion(editionSelect.value));
});

document.querySelectorAll(".nav-button[data-testament]").forEach((button) => {
  button.addEventListener("click", () => navigate(() => selectTestament(button.dataset.testament)));
});

illustrationsNavButton.addEventListener("click", showIllustrationGallery);
document.querySelector("#back-to-reader").addEventListener("click", showReaderView);

bookSearch.addEventListener("input", () => renderBooks(bookSearch.value));
passageSearch.addEventListener("input", () => renderVerses(passageSearch.value));
chapterSelect.addEventListener("change", () => {
  navigate(() => {
    activeChapter = Number(chapterSelect.value);
    renderCurrentChapter();
    selectArtwork(books.indexOf(activeBook), { scroll: false });
  });
});


document.querySelector("#view-art-button").addEventListener("click", () => showFullArtwork(activeArtworkIndex));
document.querySelector("#close-artwork-dialog").addEventListener("click", () => artworkDialog.close());
document.querySelector("#previous-artwork").addEventListener("click", () => {
  showFullArtwork((activeArtworkIndex + artworkCards.length - 1) % artworkCards.length);
});
document.querySelector("#next-artwork").addEventListener("click", () => {
  showFullArtwork((activeArtworkIndex + 1) % artworkCards.length);
});
artworkDialog.addEventListener("click", (event) => {
  if (event.target === artworkDialog) {
    artworkDialog.close();
  }
});
document.addEventListener("keydown", (event) => {
  if (!artworkDialog.open) {
    return;
  }
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    showFullArtwork((activeArtworkIndex + artworkCards.length - 1) % artworkCards.length);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    showFullArtwork((activeArtworkIndex + 1) % artworkCards.length);
  } else if (event.key === "Escape") {
    event.preventDefault();
    artworkDialog.close();
  }
});

bookmarkButton.addEventListener("click", () => {
  if (!bible) {
    return;
  }
  if (localStorage.getItem(bookmarkStorageKey) === currentReference()) {
    localStorage.removeItem(bookmarkStorageKey);
  } else {
    localStorage.setItem(bookmarkStorageKey, currentReference());
  }
  updateBookmark();
});

document.querySelector("#retry-load").addEventListener("click", loadBibleText);

const settingsDialog = document.querySelector("#settings-dialog");
const fontSizeInput = document.querySelector("#font-size");
const fontSizeOutput = document.querySelector("#font-size-output");
const savedFontSize = Number(localStorage.getItem("bible-reader-font-size")) || 19;
document.documentElement.style.setProperty("--scripture-size", `${savedFontSize}px`);
fontSizeInput.value = String(savedFontSize);
fontSizeOutput.value = `${savedFontSize} px`;

document.querySelector("#open-settings").addEventListener("click", () => settingsDialog.showModal());
fontSizeInput.addEventListener("input", () => {
  const size = Number(fontSizeInput.value);
  document.documentElement.style.setProperty("--scripture-size", `${size}px`);
  fontSizeOutput.value = `${size} px`;
  localStorage.setItem("bible-reader-font-size", String(size));
});


/* ------------------------------------------------------------------ */
/* Read aloud, music and hide-picture                                  */
/* ------------------------------------------------------------------ */
let readingKey = null;
const listenPlay = document.querySelector("#listen-play");
const listenStop = document.querySelector("#listen-stop");
const listenStatus = document.querySelector("#listen-status");
const musicButton = document.querySelector("#music-button");
const toggleArtButton = document.querySelector("#toggle-art-button");
const artHiddenKey = "bible-reader-art-hidden";

function speakable(text) {
  return text.replace(/[[\]]/g, "").replace(/\s+/g, " ").trim();
}

function spokenReference(code, [fromChapter, fromVerse], [toChapter, toVerse]) {
  const name = booksByCode.get(code).name;
  const unit = code === "PSA" ? "Psalm" : "chapter";
  const lastVerse = bible.get(code)[toChapter - 1].length;
  if (fromVerse === 1 && toVerse === lastVerse) {
    return fromChapter === toChapter ? `${name}, ${unit} ${fromChapter}.` : `${name}, ${unit}s ${fromChapter} to ${toChapter}.`;
  }
  if (fromChapter === toChapter) {
    return fromVerse === toVerse
      ? `${name}, ${unit} ${fromChapter}, verse ${fromVerse}.`
      : `${name}, ${unit} ${fromChapter}, verses ${fromVerse} to ${toVerse}.`;
  }
  return `${name}, ${unit} ${fromChapter} verse ${fromVerse}, to ${unit} ${toChapter} verse ${toVerse}.`;
}

function narrationPage() {
  if (isCollection()) {
    const section = activeVersion.sections[activeSectionIndex];
    const items = [];
    for (const { passage, verses } of sectionVerses(section)) {
      items.push({ key: null, text: spokenReference(passage.code, passage.from, passage.to) });
      for (const item of verses) {
        items.push({ key: `${passage.code} ${item.chapter}:${item.verse}`, text: speakable(item.text) });
      }
    }
    return { intro: `${section.title}.`, items };
  }
  const verses = bible.get(activeBook.code)[activeChapter - 1];
  const unit = activeBook.code === "PSA" ? "Psalm" : "Chapter";
  return {
    intro: `${activeBook.name}. ${unit} ${activeChapter}.`,
    items: verses.map((text, index) => ({ key: index + 1, text: speakable(text) }))
  };
}

// Moves to the next chapter, book or reading when a page has been read.
function narrationNextPage() {
  if (isCollection()) {
    if (activeSectionIndex + 1 >= activeVersion.sections.length) {
      return false;
    }
    selectSection(activeSectionIndex + 1);
    return true;
  }
  if (activeChapter < activeBook.chapters) {
    activeChapter += 1;
    renderCurrentChapter();
    selectArtwork(books.indexOf(activeBook), { scroll: false });
    return true;
  }
  const list = versionBooks();
  const position = list.findIndex((book) => book.code === activeBook.code);
  if (position === -1 || position + 1 >= list.length) {
    return false;
  }
  selectBook(list[position + 1]);
  return true;
}

function readingLabel(key) {
  if (key === null || key === undefined) {
    return "";
  }
  if (isCollection()) {
    const [code, place] = String(key).split(" ");
    return `${booksByCode.get(code).name} ${place}`;
  }
  return `${activeBook.name} ${activeChapter}:${key}`;
}

function pageLabel() {
  return isCollection() ? activeVersion.sections[activeSectionIndex].title : `${activeBook.name} ${activeChapter}`;
}

function highlightReading(key) {
  readingKey = key;
  versesElement.querySelectorAll(".verse.is-reading").forEach((row) => row.classList.remove("is-reading"));
  if (key === null) {
    listenStatus.textContent = `Reading aloud · ${pageLabel()}`;
    return;
  }
  const row = versesElement.querySelector(`.verse[data-key="${CSS.escape(String(key))}"]`);
  if (row) {
    row.classList.add("is-reading");
    row.scrollIntoView({ block: "center", behavior: "smooth" });
  }
  listenStatus.textContent = `Reading aloud · ${readingLabel(key)}`;
}

function narrationState(state) {
  const playing = state === "playing";
  listenPlay.classList.toggle("is-playing", playing);
  document.querySelector("#listen-play-icon").textContent = playing ? "❚❚" : "▶";
  document.querySelector("#listen-play-label").textContent = playing ? "Pause" : (state === "paused" ? "Resume" : "Listen");
  listenStop.disabled = state === "stopped";
  listenStatus.hidden = state === "stopped";
  if (state === "paused") {
    listenStatus.textContent = `Paused · ${readingLabel(readingKey) || pageLabel()}`;
  }
  music.duck(playing);
  if ("mediaSession" in navigator) {
    navigator.mediaSession.playbackState = playing ? "playing" : (state === "paused" ? "paused" : "none");
  }
}

const music = new AmbientMusic();
const narrator = new Narrator({
  page: narrationPage,
  startKey: () => activeVerse,
  nextPage: narrationNextPage,
  highlight: highlightReading,
  onState: narrationState
});

// Choosing a new place while listening keeps reading from the new place.
function navigate(action) {
  const wasPlaying = narrator.state === "playing";
  narrator.stop();
  action();
  if (wasPlaying) {
    narrator.play();
  }
}

if (!narrator.supported) {
  listenPlay.disabled = true;
  listenPlay.title = "Read-aloud is not available in this browser.";
}
listenPlay.addEventListener("click", () => {
  if (bible) {
    narrator.toggle();
  }
});
listenStop.addEventListener("click", () => narrator.stop());

if ("mediaSession" in navigator) {
  navigator.mediaSession.setActionHandler("play", () => narrator.play());
  navigator.mediaSession.setActionHandler("pause", () => narrator.pause());
  navigator.mediaSession.setActionHandler("stop", () => narrator.stop());
}

// Music
function updateMusicButton() {
  musicButton.setAttribute("aria-pressed", String(music.playing));
  document.querySelector("#music-label").textContent = music.playing ? "Music on" : "Music";
}
if (!music.supported) {
  musicButton.disabled = true;
}
musicButton.addEventListener("click", async () => {
  if (music.playing) {
    music.stop();
  } else {
    await music.start();
    music.duck(narrator.state === "playing");
  }
  updateMusicButton();
});

// Hide or show the picture above the text
function setArtHidden(hidden) {
  readerContent.classList.toggle("art-hidden", hidden);
  toggleArtButton.setAttribute("aria-pressed", String(hidden));
  document.querySelector("#toggle-art-label").textContent = hidden ? "Show picture" : "Hide picture";
  toggleArtButton.title = hidden ? "Show the picture above the text" : "Hide the picture to make more room for reading";
  localStorage.setItem(artHiddenKey, hidden ? "1" : "0");
}
setArtHidden(localStorage.getItem(artHiddenKey) === "1");
toggleArtButton.addEventListener("click", () => setArtHidden(!readerContent.classList.contains("art-hidden")));

// Settings: voice, speed, music volume
const voiceSelect = document.querySelector("#voice-select");
const speechRate = document.querySelector("#speech-rate");
const speechRateOutput = document.querySelector("#speech-rate-output");
const musicVolume = document.querySelector("#music-volume");
const musicVolumeOutput = document.querySelector("#music-volume-output");

function renderVoiceOptions() {
  const voices = narrator.voices();
  const current = narrator.pickVoice();
  voiceSelect.replaceChildren();
  if (!voices.length) {
    const option = document.createElement("option");
    option.textContent = narrator.supported ? "System default voice" : "Read-aloud not available";
    voiceSelect.append(option);
    voiceSelect.disabled = !narrator.supported;
    return;
  }
  voiceSelect.disabled = false;
  for (const voice of voices) {
    const option = document.createElement("option");
    option.value = voice.voiceURI;
    option.textContent = `${voice.name} (${voice.lang})${voice.localService ? "" : " · online"}`;
    voiceSelect.append(option);
  }
  if (current) {
    voiceSelect.value = current.voiceURI;
  }
}
if (narrator.supported) {
  renderVoiceOptions();
  speechSynthesis.addEventListener("voiceschanged", renderVoiceOptions);
}
voiceSelect.addEventListener("change", () => narrator.setVoice(voiceSelect.value));

speechRate.value = String(narrator.rate);
speechRateOutput.value = `${narrator.rate.toFixed(2)}×`;
speechRate.addEventListener("input", () => {
  narrator.setRate(Number(speechRate.value));
  speechRateOutput.value = `${Number(speechRate.value).toFixed(2)}×`;
});

musicVolume.value = String(music.volume);
musicVolumeOutput.value = `${Math.round(music.volume * 100)}%`;
musicVolume.addEventListener("input", () => {
  music.setVolume(Number(musicVolume.value));
  musicVolumeOutput.value = `${Math.round(Number(musicVolume.value) * 100)}%`;
});

renderArtwork();
selectArtwork(0, { scroll: false });
renderBooks();
loadBibleText();
