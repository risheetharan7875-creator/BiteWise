import { Link } from 'react-router-dom'

import { ROUTES } from '@/app/routes'
import { PageHeader } from '@/components/common/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export default function NotFoundPage() {
  return (
    <div className="mx-auto w-full max-w-xl py-12">
      <PageHeader
        title="Page not found"
        description="The requested route does not exist in the BiteWise foundation."
      />
      <Card>
        <CardHeader>
          <CardTitle>Check the address or start again</CardTitle>
          <CardDescription>
            All confirmed foundation pages are available from the navigation menu.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to={ROUTES.welcome}>Go to welcome</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={ROUTES.dashboard}>Open dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
