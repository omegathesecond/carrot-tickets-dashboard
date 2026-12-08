type ApplicationSummary = { profile: { businessName: string }; createdAt: string; status: string; paymentStatus: string };
export function ApplicationHeading({ application: a }: { application: ApplicationSummary }) {
  return (
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <h4 className="font-bold">{a.profile.businessName}</h4>
          <p className="text-sm text-muted-foreground">
            Submitted {new Date(a.createdAt).toLocaleString()}
          </p>
        </div>
        <span className="text-sm capitalize">
          {a.status} · Payment: {a.paymentStatus.replace('_', ' ')}
        </span>
      </div>
  );
}
