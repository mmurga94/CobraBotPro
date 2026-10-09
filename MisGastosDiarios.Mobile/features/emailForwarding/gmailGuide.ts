import { GuideImage } from './components/GuideImages'

// Capturas de Gmail en la computadora, en español, recortadas alrededor de lo que hay que tocar (la flecha
// roja viene en la captura). Sin datos del usuario: lo personal queda fuera del recorte.

export const ADD_ADDRESS_GUIDE: GuideImage[] = [
  {
    caption: 'Haz clic en ⚙',
    source: require('../../assets/images/email-forwarding/gmail-settings-gear.png'),
    aspectRatio: 418 / 66,
  },
  {
    caption: 'Haz clic en «Ver toda la configuración»',
    source: require('../../assets/images/email-forwarding/gmail-see-all-settings.png'),
    aspectRatio: 335 / 290,
  },
  {
    caption: 'Entra a «Reenvío y correo POP/IMAP»',
    source: require('../../assets/images/email-forwarding/gmail-forwarding-tab.png'),
    aspectRatio: 540 / 100,
  },
  {
    caption: 'Haz clic en «Agregar una dirección de reenvío»',
    source: require('../../assets/images/email-forwarding/gmail-add-forwarding-address.png'),
    aspectRatio: 510 / 100,
  },
  {
    caption: 'Pega tu dirección de Cerdito y haz clic en «Siguiente»',
    source: require('../../assets/images/email-forwarding/gmail-add-forwarding-dialog.png'),
    aspectRatio: 572 / 256,
  },
]
