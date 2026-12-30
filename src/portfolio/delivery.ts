// An HTTP success alone can also be an HTML response or an activation notice.
export async function confirmDelivery(response: Response) {
  if (!response.ok) throw Error('Request rejected')
  const result = await response.json()
  if (result?.success !== true && result?.success !== 'true') throw Error('Submission unconfirmed')
}
