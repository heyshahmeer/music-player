import { useRef, useState } from "react";
import { DynamicArray, Playlist, Queue, Stack, HashTable, mergeSort, binarySearch, shuffle } from "./dsa/DoublyLinkedList";
import type { DNode } from "./dsa/DoublyLinkedList";

type Song = { id: number; title: string; url: string };

const byTitle = (a: Song, b: Song) => {
  const x = a.title.toLowerCase(), y = b.title.toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
};

function createStore() {
  return {
    library: new DynamicArray<Song>(),
    playlist: new Playlist<Song>(),
    nodes: new HashTable<DNode<Song>>(),
    queue: new Queue<Song>(),
    history: new Stack<Song>(),
  };
}

export default function App() {
  const [store, setStore] = useState(createStore);
  const [current, setCurrent] = useState<Song | null>(null);
  const [repeat, setRepeat] = useState(false);
  const [query, setQuery] = useState("");
  const [, setVersion] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const nextId = useRef(0);
  const refresh = () => setVersion((v) => v + 1);

  function addFiles(files: FileList | null) {
    if (!files) return;
    for (let i = 0; i < files.length; i++) {
      const song = {
        id: nextId.current++,
        title: files[i].name.replace(/\.[^.]+$/, ""),
        url: URL.createObjectURL(files[i]),
      };
      store.library.add(song);
      store.nodes.set(song.id, store.playlist.append(song));
    }
    refresh();
  }

  function play(song: Song, remember = true) {
    if (remember && current) store.history.push(current);
    if (current?.id === song.id && audio.current) {
      audio.current.currentTime = 0;
      audio.current.play();
    }
    setCurrent(song);
    refresh();
  }

  const node = current ? store.nodes.get(current.id) : null;

  function next() {
    let song = store.queue.dequeue();
    while (song && !store.nodes.get(song.id)) song = store.queue.dequeue(); // skip removed
    song ??= node?.next.value ?? store.playlist.head?.value ?? null;
    if (song) play(song);
  }

  function previous() {
    let song = store.history.pop();
    while (song && !store.nodes.get(song.id)) song = store.history.pop();
    song ??= node?.prev.value ?? null;
    if (song) play(song, false);
  }

  function ended() {
    const atEnd = node?.next === store.playlist.head;
    if (!atEnd || repeat || queued.length > 0) next();
  }

  function rebuild(order: Song[]) {
    const fresh = createStore();
    fresh.queue = store.queue;
    fresh.history = store.history;
    fresh.library = store.library;
    for (let i = 0; i < order.length; i++)
      fresh.nodes.set(order[i].id, fresh.playlist.append(order[i]));
    setStore(fresh);
  }

  function remove(song: Song) {
    const target = store.nodes.get(song.id);
    if (!target) return;
    store.playlist.remove(target);
    store.nodes.delete(song.id);
    store.library.remove(song);
    URL.revokeObjectURL(song.url);
    if (current?.id === song.id) {
      setCurrent(null);
      setPlaying(false);
      setTime(0);
      setDuration(0);
    }
    refresh();
  }

  function search() {
    const text = query.trim().toLowerCase();
    if (!text) return;
    const sorted = mergeSort(store.library.toArray(), byTitle);
    const song = binarySearch(sorted, text, (s) => s.title);
    if (song) play(song);
    else alert("No title starts with that.");
  }

  const songs: Song[] = [];
  const head = store.playlist.head;
  if (head) {
    let n = head;
    do {
      songs[songs.length] = n.value;
      n = n.next;
    } while (n !== head);
  }
  const waiting = store.queue.toArray();
  const queued: Song[] = [];
  for (let i = 0; i < waiting.length; i++)
    if (store.nodes.get(waiting[i].id)) queued[queued.length] = waiting[i];

  const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;

  function toggle() {
    if (!current) {
      if (head) play(head.value);
    } else if (audio.current?.paused) audio.current.play();
    else audio.current?.pause();
  }

  return (
    <main>
      <audio
        ref={audio}
        src={current?.url}
        autoPlay
        onEnded={ended}
        onError={() => current && alert("This browser cannot play that file type.")}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          setDuration(Number.isFinite(d) ? d : 0);
        }}
        onEmptied={() => { setTime(0); setDuration(0); }}
      />

      <header>
        <h1>My music</h1>
        <label className="add">
          Add songs
          <input
            type="file"
            multiple
            onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }}
          />
        </label>
      </header>

      <section className="deck">
        <p className="now">{current ? current.title : "Nothing playing"}</p>
        <input
          className="seek"
          type="range"
          aria-label="Seek"
          min={0}
          max={duration || 1}
          step={0.1}
          value={time}
          onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value); }}
        />
        <div className="times"><span>{clock(time)}</span><span>{clock(duration)}</span></div>
        <div className="controls">
          <button onClick={previous}>Prev</button>
          <button className="play" onClick={toggle}>{playing ? "Pause" : "Play"}</button>
          <button onClick={next}>Next</button>
        </div>
      </section>

      <div className="tools">
        <input
          placeholder="Search title, press Enter"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && search()}
        />
        <button onClick={() => rebuild(mergeSort(store.library.toArray(), byTitle))}>Sort</button>
        <button onClick={() => rebuild(shuffle(store.library.toArray()))}>Shuffle</button>
        <button className={repeat ? "on" : ""} aria-pressed={repeat} onClick={() => setRepeat(!repeat)}>Repeat</button>
      </div>

      <ul>
        {songs.map((s) => (
          <li key={s.id} className={s.id === current?.id ? "active" : ""}>
            <button className="title" onClick={() => play(s)}>{s.title}</button>
            <button onClick={() => { store.queue.enqueue(s); refresh(); }}>Queue</button>
            <button aria-label={`Remove ${s.title}`} onClick={() => remove(s)}>Remove</button>
          </li>
        ))}
      </ul>

      {queued.length > 0 && <p className="queue">Up next: {queued.map((s) => s.title).join(", ")}</p>}
    </main>
  );
}