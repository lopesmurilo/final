import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

function capacitor(...args) {
  const result = spawnSync(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', ...args], {
    stdio: 'inherit',
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
}

const manifestPath = 'android/app/src/main/AndroidManifest.xml'
if (!existsSync(manifestPath)) capacitor('add', 'android')

let manifest = readFileSync(manifestPath, 'utf8')
const permissions = ['INTERNET', 'ACCESS_COARSE_LOCATION', 'ACCESS_FINE_LOCATION', 'POST_NOTIFICATIONS']
for (const permission of permissions) {
  const name = 'android.permission.' + permission
  if (!manifest.includes('"' + name + '"')) {
    if (!manifest.includes('</manifest>')) throw new Error('AndroidManifest.xml inválido.')
    manifest = manifest.replace('</manifest>', '    <uses-permission android:name="' + name + '" />\n</manifest>')
  }
}
writeFileSync(manifestPath, manifest)
capacitor('sync', 'android')
