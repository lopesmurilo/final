import { Capacitor } from '@capacitor/core'
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { Geolocation } from '@capacitor/geolocation'
import { LocalNotifications } from '@capacitor/local-notifications'

export async function takePhoto() {
  const photo = await Camera.getPhoto({
    source: CameraSource.Camera,
    resultType: CameraResultType.Uri,
    quality: 80,
    width: 1600,
    saveToGallery: false,
  })
  if (!photo.webPath) throw new Error('A câmera não retornou uma imagem.')
  const response = await fetch(photo.webPath)
  if (!response.ok) throw new Error('Não foi possível ler a imagem capturada.')
  const blob = await response.blob()
  if (blob.type.startsWith('image/')) return blob
  const format = photo.format === 'jpg' ? 'jpeg' : photo.format
  return new Blob([blob], { type: 'image/' + format })
}

export async function locate() {
  if (Capacitor.isNativePlatform()) {
    let permissions = await Geolocation.checkPermissions()
    if (permissions.location !== 'granted' && permissions.coarseLocation !== 'granted') {
      permissions = await Geolocation.requestPermissions()
    }
    if (permissions.location !== 'granted' && permissions.coarseLocation !== 'granted') {
      throw new Error('Autorize a localização nas configurações do celular.')
    }
  }
  const { coords } = await Geolocation.getCurrentPosition({
    enableHighAccuracy: true,
    timeout: 15000,
  })
  return coords
}

export async function notifyHighRisk() {
  if (!Capacitor.isNativePlatform()) return false
  let permission = await LocalNotifications.checkPermissions()
  if (permission.display !== 'granted') permission = await LocalNotifications.requestPermissions()
  if (permission.display !== 'granted') return false

  await LocalNotifications.schedule({
    notifications: [{
      id: Math.floor(Date.now() % 2147483646) + 1,
      title: 'Árvore com risco alto',
      body: 'Abra o protocolo de poda preventiva com a equipe responsável.',
    }],
  })
  return true
}
