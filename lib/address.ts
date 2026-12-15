export const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','DC','FL','GA','HI','ID','IL','IN','IA','KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
]

export function isValidZip(zip: string) {
  return /^\d{5}(-\d{4})?$/.test(zip.trim())
}

export function formatClientAddress(client: {
  street?: string | null
  city?: string | null
  state?: string | null
  zip?: string | null
  address?: string | null
}) {
  const cityLine = [client.city, client.state].filter(Boolean).join(', ')
  const structured = [client.street, cityLine, client.zip].filter(Boolean).join(', ')
  return structured || client.address || ''
}

export function composeAddress(street: string, city: string, state: string, zip: string) {
  return formatClientAddress({ street, city, state, zip })
}
