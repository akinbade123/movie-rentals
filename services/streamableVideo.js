// Rebuilds MP4 files that start slowly in a browser. Some downloaded videos
// are saved as many small fragments, or with their index at the end. The
// picture and sound are copied as they are, so no quality is lost.

// Reads the names of the outer sections ("boxes") of an MP4 file, in order.
function listBoxes(buffer) {
  const boxes = [];
  let offset = 0;

  while (offset + 8 <= buffer.length) {
    let size = buffer.readUInt32BE(offset);
    boxes.push(buffer.toString("latin1", offset + 4, offset + 8));

    if (size === 1 && offset + 16 <= buffer.length) {
      size = Number(buffer.readBigUInt64BE(offset + 8));
    }
    if (size < 8) break;
    offset += size;
  }

  return boxes;
}

function startsSlowly(buffer) {
  const boxes = listBoxes(buffer);
  if (boxes[0] !== "ftyp") return false;

  const index = boxes.indexOf("moov");
  const media = boxes.indexOf("mdat");
  return boxes.includes("moof") || (media !== -1 && media < index);
}

async function rebuild(buffer) {
  const {
    ALL_FORMATS,
    BufferSource,
    BufferTarget,
    Conversion,
    Input,
    Mp4OutputFormat,
    Output,
  } = await import("mediabunny");

  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target: new BufferTarget(),
  });
  const conversion = await Conversion.init({
    input: new Input({ formats: ALL_FORMATS, source: new BufferSource(buffer) }),
    output,
    showWarnings: false,
  });

  if (!conversion.isValid || conversion.discardedTracks.length > 0) {
    throw new Error("The video has a track that can't be copied.");
  }

  await conversion.execute();
  return Buffer.from(output.target.buffer);
}

// Returns a version that starts quickly, or the original if it is already
// fine or can't be rebuilt.
async function makeStreamable(buffer) {
  if (!startsSlowly(buffer)) return buffer;

  try {
    return await rebuild(buffer);
  } catch (error) {
    console.error("Could not rebuild video:", error.message);
    return buffer;
  }
}

module.exports = { listBoxes, makeStreamable, startsSlowly };
