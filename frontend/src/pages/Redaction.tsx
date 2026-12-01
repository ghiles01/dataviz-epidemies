/** La rédaction et la validation des articles se font dans le tableau de bord (maquette 5) :
 *  l'ancienne adresse #/redaction y renvoie. */
import { Navigate } from 'react-router-dom'

export default function Redaction() {
  return <Navigate to="/tableau-de-bord" replace />
}
