/** Minimal protobuf wire codec for the fields used by Star Citizen's local telemetry. */
const MAX_MESSAGE = 8 * 1024 * 1024;

export function readVarint(bytes, offset) {
  let value = 0n;
  for (let i = 0; i < 10; i++) {
    if (offset >= bytes.length) throw new Error('Truncated protobuf varint');
    const byte = bytes[offset++];
    value |= BigInt(byte & 0x7f) << BigInt(i * 7);
    if ((byte & 0x80) === 0) return [value, offset];
  }
  throw new Error('Protobuf varint exceeds 10 bytes');
}

export function fields(bytes) {
  if (!Buffer.isBuffer(bytes)) return new Map();
  const result = new Map();
  let pos = 0;
  while (pos < bytes.length) {
    let key;
    [key, pos] = readVarint(bytes, pos);
    const number = Number(key >> 3n);
    const wire = Number(key & 7n);
    if (!number || number > 536870911) throw new Error('Invalid protobuf field number');
    let value;
    if (wire === 0) {
      [value, pos] = readVarint(bytes, pos);
    } else if (wire === 1 || wire === 5) {
      const len = wire === 1 ? 8 : 4;
      if (pos + len > bytes.length) throw new Error('Truncated protobuf fixed value');
      value = bytes.subarray(pos, pos + len);
      pos += len;
    } else if (wire === 2) {
      let size;
      [size, pos] = readVarint(bytes, pos);
      if (size > BigInt(MAX_MESSAGE)) throw new Error('Protobuf field exceeds size limit');
      if (pos + Number(size) > bytes.length) throw new Error('Truncated protobuf bytes');
      value = bytes.subarray(pos, pos + Number(size));
      pos += Number(size);
    } else {
      throw new Error(`Unsupported protobuf wire type ${wire}`);
    }
    const a = result.get(number) ?? [];
    a.push({ wire, value });
    result.set(number, a);
  }
  return result;
}

export function nested(bytes, ...path) {
  let value = bytes;
  for (const field of path) {
    const item = fields(value).get(field)?.find(item => item.wire === 2);
    if (!item) return undefined;
    value = item.value;
  }
  return value;
}

export function numberAt(bytes, field, defaultValue = undefined) {
  const item = fields(bytes).get(field)?.find(item => item.wire === 0);
  return item ? Number(item.value) : defaultValue;
}

export function hasAt(bytes, field) {
  return fields(bytes).has(field);
}

export function stringAt(bytes, field) {
  const item = fields(bytes).get(field)?.find(item => item.wire === 2);
  return item ? item.value.toString('utf8') : '';
}

export function encodeVarint(value) {
  let n = BigInt(value);
  if (n < 0n) throw new Error('Unsigned protobuf varint must be non-negative');
  const out = [];
  do {
    let b = Number(n & 0x7fn);
    n >>= 7n;
    if (n) b |= 0x80;
    out.push(b);
  } while (n);
  return Buffer.from(out);
}

export function encodeString(field, text) {
  const data = Buffer.from(String(text), 'utf8');
  return Buffer.concat([encodeVarint(field * 8 + 2), encodeVarint(data.length), data]);
}

export function grpcFrame(payload = Buffer.alloc(0)) {
  if (payload.length > MAX_MESSAGE) throw new Error('gRPC message exceeds size limit');
  const prefix = Buffer.alloc(5);
  prefix.writeUInt32BE(payload.length, 1);
  return Buffer.concat([prefix, payload]);
}

/** Handles gRPC frame boundaries across arbitrary HTTP/2 DATA chunks. */
export class GrpcDecoder {
  constructor(onMessage) {
    this.onMessage = onMessage;
    this.remaining = Buffer.alloc(0);
  }
  push(chunk) {
    this.remaining = Buffer.concat([this.remaining, chunk]);
    while (this.remaining.length >= 5) {
      if (this.remaining[0] !== 0) throw new Error('Compressed gRPC responses are unsupported');
      const len = this.remaining.readUInt32BE(1);
      if (len > MAX_MESSAGE) throw new Error('gRPC message exceeds size limit');
      if (this.remaining.length < 5 + len) break;
      const message = this.remaining.subarray(5, 5 + len);
      this.remaining = this.remaining.subarray(5 + len);
      this.onMessage(message);
    }
  }
}
