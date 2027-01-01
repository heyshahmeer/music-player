// Dynamic array: the song library
export class DynamicArray<T> {
  private items: T[] = new Array<T>(4);
  size = 0;

  add(item: T) { // O(1) amortized
    if (this.size === this.items.length) {
      const bigger = new Array<T>(this.size * 2);
      for (let i = 0; i < this.size; i++) bigger[i] = this.items[i];
      this.items = bigger;
    }
    this.items[this.size++] = item;
  }

  get(i: number) { return this.items[i]; } // O(1)

  remove(item: T) { // O(n): linear search, then shift left
    let i = 0;
    while (i < this.size && this.items[i] !== item) i++;
    if (i === this.size) return;
    for (; i < this.size - 1; i++) this.items[i] = this.items[i + 1];
    this.size--;
  }

  toArray() { // O(n)
    const out = new Array<T>(this.size);
    for (let i = 0; i < this.size; i++) out[i] = this.items[i];
    return out;
  }
}

// Circular doubly linked list: the playing order
export class DNode<T> {
  value: T;
  prev: DNode<T> = this;
  next: DNode<T> = this;
  constructor(value: T) { this.value = value; }
}

export class Playlist<T> {
  head: DNode<T> | null = null;

  append(value: T) { // O(1)
    const node = new DNode(value);
    if (!this.head) this.head = node;
    else {
      const tail = this.head.prev;
      tail.next = node;
      node.prev = tail;
      node.next = this.head;
      this.head.prev = node;
    }
    return node;
  }

  remove(node: DNode<T>) { // O(1)
    if (node.next === node) {
      this.head = null;
      return;
    }
    node.prev.next = node.next;
    node.next.prev = node.prev;
    if (this.head === node) this.head = node.next;
  }
}

// Linked list node for queue, stack and hash table
class Node<T> {
  value: T;
  next: Node<T> | null;
  constructor(value: T, next: Node<T> | null = null) {
    this.value = value;
    this.next = next;
  }
}

// Queue: "play next", first in first out
export class Queue<T> {
  private front: Node<T> | null = null;
  private rear: Node<T> | null = null;

  enqueue(value: T) { // O(1)
    const node = new Node(value);
    if (this.rear) this.rear.next = node;
    else this.front = node;
    this.rear = node;
  }

  dequeue(): T | null { // O(1)
    if (!this.front) return null;
    const value = this.front.value;
    this.front = this.front.next;
    if (!this.front) this.rear = null;
    return value;
  }

  toArray() {
    const out: T[] = [];
    for (let n = this.front; n; n = n.next) out[out.length] = n.value;
    return out;
  }
}

// Stack: play history, last in first out
export class Stack<T> {
  private top: Node<T> | null = null;

  push(value: T) { this.top = new Node(value, this.top); } // O(1)

  pop(): T | null { // O(1)
    if (!this.top) return null;
    const value = this.top.value;
    this.top = this.top.next;
    return value;
  }
}

// Hash table with chaining: song id -> value
export class HashTable<V> {
  private buckets = new Array<Node<{ key: number; value: V }> | null>(31);

  set(key: number, value: V) { // O(1) average; keys are unique
    const i = key % 31;
    this.buckets[i] = new Node({ key, value }, this.buckets[i] ?? null);
  }

  delete(key: number) { // O(1) average
    const i = key % 31;
    let prev: Node<{ key: number; value: V }> | null = null;
    for (let n = this.buckets[i]; n; prev = n, n = n.next) {
      if (n.value.key !== key) continue;
      if (prev) prev.next = n.next;
      else this.buckets[i] = n.next;
      return;
    }
  }

  get(key: number): V | null {
    for (let n = this.buckets[key % 31]; n; n = n.next)
      if (n.value.key === key) return n.value.value;
    return null;
  }
}

// Merge sort: O(n log n)
export function mergeSort<T>(a: T[], compare: (x: T, y: T) => number): T[] {
  if (a.length <= 1) return a;
  const mid = Math.floor(a.length / 2);
  const left = new Array<T>(mid);
  const right = new Array<T>(a.length - mid);
  for (let i = 0; i < a.length; i++) {
    if (i < mid) left[i] = a[i];
    else right[i - mid] = a[i];
  }
  const l = mergeSort(left, compare);
  const r = mergeSort(right, compare);
  const out = new Array<T>(a.length);
  let i = 0, j = 0;
  for (let k = 0; k < out.length; k++) {
    if (j >= r.length || (i < l.length && compare(l[i], r[j]) <= 0)) out[k] = l[i++];
    else out[k] = r[j++];
  }
  return out;
}

// Binary search: first title starting with the text, O(log n)
export function binarySearch<T>(sorted: T[], text: string, title: (x: T) => string) {
  let low = 0, high = sorted.length - 1;
  let found: T | null = null;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const start = title(sorted[mid]).toLowerCase().slice(0, text.length);
    if (start >= text) {
      if (start === text) found = sorted[mid];
      high = mid - 1;
    } else low = mid + 1;
  }
  return found;
}

// Fisher-Yates shuffle: O(n)
export function shuffle<T>(a: T[]) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = a[i];
    a[i] = a[j];
    a[j] = temp;
  }
  return a;
}