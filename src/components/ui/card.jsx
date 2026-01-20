import * as React from "react"
export const Card = (props) => <div className="rounded-xl border bg-white shadow" {...props} />
export const CardHeader = (props) => <div className="flex flex-col space-y-1.5 p-6" {...props} />
export const CardTitle = (props) => <h3 className="font-semibold leading-none tracking-tight" {...props} />
export const CardContent = (props) => <div className="p-6 pt-0" {...props} />