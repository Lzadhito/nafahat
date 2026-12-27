-- Cache data surah untuk arti kata dan terjemahan selain bahasa Indonesia (yang tetap di mufradat_surah).
CREATE TABLE mufradat_surah_bahasa (
  surah INTEGER NOT NULL,
  bahasa TEXT NOT NULL,
  data TEXT NOT NULL,                 -- bentuk sama dengan mufradat_surah.data; tiap kata ditambah `asal` = arti Indonesia
  diambil TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (surah, bahasa)
);
