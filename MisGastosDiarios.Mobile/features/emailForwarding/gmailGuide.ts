import { GuideImage } from './components/GuideImages'

// Capturas de Gmail en la computadora y del celular, en español, recortadas alrededor de lo que hay que
// tocar, con una flecha roja. Sin datos de nadie: lo personal queda fuera del recorte o se reemplazó por
// tu.correo@gmail.com y tu-direccion@gastos.cerdito.app.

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

export const CONFIRM_GUIDE: GuideImage[] = [
  {
    caption: 'Te llega esta notificación: tócala',
    source: require('../../assets/images/email-forwarding/cerdito-confirm-notification.jpg'),
    aspectRatio: 900 / 400,
  },
  {
    caption: 'Toca «Confirmar el reenvío»',
    source: require('../../assets/images/email-forwarding/cerdito-confirm-button.png'),
    aspectRatio: 760 / 466,
  },
  {
    caption: 'En la página de Google, toca «Confirmar»',
    source: require('../../assets/images/email-forwarding/google-confirm-forwarding.png'),
    aspectRatio: 830 / 230,
  },
  {
    caption: 'Listo: Gmail ya puede reenviarle a Cerdito',
    source: require('../../assets/images/email-forwarding/google-confirm-success.png'),
    aspectRatio: 830 / 150,
  },
]
