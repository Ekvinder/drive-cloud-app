// src/utils/fileActions.js
import { supabase } from "../supabaseClient";

/** Helper to get a signed URL for download/preview */
export async function getSignedUrl(path, expiresIn = 300) {
  const { data, error } = await supabase.storage.from("drive").createSignedUrl(path, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}

/** Download to browser via temporary link */
export async function downloadToBrowser(file) {
  if (!file?.path) throw new Error("Missing file path");
  const url = await getSignedUrl(file.path);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name || "download";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** Move to Trash by adjusting path to include '/trash/' after userId/ */
export async function moveToTrash(file, userId) {
  const oldPath = file.path; // e.g. `${userId}/12345_name.png`
  const prefix = `${userId}/`;
  const trashedPath = oldPath.startsWith(prefix)
    ? oldPath.replace(prefix, `${userId}/trash/`)
    : `${userId}/trash/${oldPath}`; // fallback

  // 1) Move object in storage
  const { error: moveErr } = await supabase.storage.from("drive").move(oldPath, trashedPath);
  if (moveErr) throw moveErr;

  // 2) Update DB row path
  const { error: dbErr } = await supabase
    .from("files")
    .update({ path: trashedPath })
    .eq("id", file.id);
  if (dbErr) throw dbErr;

  return trashedPath;
}

/** Restore from Trash => remove '/trash/' segment */
export async function restoreFromTrash(file, userId) {
  const trashedPrefix = `${userId}/trash/`;
  if (!file.path.startsWith(trashedPrefix)) throw new Error("Not in trash");

  const restoredPath = file.path.replace(`${userId}/trash/`, `${userId}/`);

  const { error: moveErr } = await supabase.storage.from("drive").move(file.path, restoredPath);
  if (moveErr) throw moveErr;

  const { error: dbErr } = await supabase
    .from("files")
    .update({ path: restoredPath })
    .eq("id", file.id);
  if (dbErr) throw dbErr;

  return restoredPath;
}

/** Delete forever (storage + DB row) */
export async function deleteForever(file) {
  const { error: remErr } = await supabase.storage.from("drive").remove([file.path]);
  if (remErr) throw remErr;
  const { error: dbErr } = await supabase.from("files").delete().eq("id", file.id);
  if (dbErr) throw dbErr;
}

/** Get versions list under userId/versions/<basename>/ */
export async function listVersions(file, userId) {
  // group by the clean base name (without any leading timestamp your upload used)
  const base = file.name;
  const folder = `${userId}/versions/${base}`;
  const { data, error } = await supabase.storage
    .from("drive")
    .list(folder, { limit: 100, sortBy: { column: "name", order: "desc" } });
  if (error) throw error;

  // Build absolute paths for each version
  return (data || []).map((item) => ({
    name: item.name,
    path: `${folder}/${item.name}`,
    created_at: item.created_at,
  }));
}

/** Replace the file with a new file. Archive old into versions folder and overwrite original. */
export async function replaceWithNewVersion(file, newFile, userId) {
  // 1) Copy current -> archive
  const base = file.name;
  const archivePath = `${userId}/versions/${base}/${Date.now()}_${base}`;
  const { error: copyErr } = await supabase.storage.from("drive").copy(file.path, archivePath);
  if (copyErr) throw copyErr;

  // Insert a DB row for the archived copy (so it appears in “All files” if you want, or you can skip)
  await supabase.from("files").insert([
    {
      user_id: userId,
      name: base,          // keep same display name
      path: archivePath,   // points to archive
      size: file.size ?? null,
      type: file.type ?? null,
    },
  ]).then(({ error: vErr }) => {
    // Non-fatal if RLS prevents listing archived in AllFiles; you can ignore
    if (vErr) console.warn("Version row insert warning:", vErr.message);
  });

  // 2) Overwrite original with new content
  const { error: upErr } = await supabase.storage
    .from("drive")
    .upload(file.path, newFile, { upsert: true });
  if (upErr) throw upErr;

  // 3) Update live row size/type
  const { error: dbErr } = await supabase
    .from("files")
    .update({ size: newFile.size, type: newFile.type })
    .eq("id", file.id);
  if (dbErr) throw dbErr;
}

/** Revert a version back to the live path (copy) */
export async function revertVersion(file, versionPath) {
  const { error: cpErr } = await supabase.storage
    .from("drive")
    .copy(versionPath, file.path); // overwrite live
  if (cpErr) throw cpErr;
}
