import { useParams } from 'react-router-dom'
import { PageView } from '../../components/PageView'

export const ReadingListDetail = (): JSX.Element => {
  const { id } = useParams<{ id: string }>()
  return (
    <PageView
      title="Reading List"
      description={`Viewing reading list id: ${id ?? 'unknown'}.`}
    />
  )
}
