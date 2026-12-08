import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabase = url && key ? createClient(url, key) : null

export async function saveTree(userId, id, fields, photo, coords) {
  const path = `${userId}/${id}`
  const { error: uploadError } = await supabase.storage.from('arborizacao-urbana').upload(path, photo, {
    contentType: photo.type,
    upsert: true,
  })
  if (uploadError) throw uploadError

  const { error } = await supabase.from('arvores_censo').upsert({
    id,
    user_id: userId,
    ...fields,
    foto_url: path,
    latitude: coords.latitude,
    longitude: coords.longitude,
  }, { onConflict: 'id', ignoreDuplicates: true })
  if (error) throw error
}

export async function listTrees() {
  const { data, error } = await supabase.from('arvores_censo').select('*')
    .order('criado_em', { ascending: false }).limit(50)
  if (error) throw error
  if (!data.length) return []

  const paths = data.map(tree => tree.foto_url)
  const { data: signed } = await supabase.storage.from('arborizacao-urbana').createSignedUrls(paths, 3600)
  const previews = new Map(signed?.map(item => [item.path, item.signedUrl]))
  return data.map(tree => ({ ...tree, preview: previews.get(tree.foto_url) }))
}
