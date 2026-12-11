import React, { useState } from "react";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import abreviarHash from "@/functions/abreviateHash";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCopy } from "@fortawesome/free-solid-svg-icons";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RequestStatus, useGetAllRequests } from "@/hooks/LendV2/useGetAllRequests";

function RequestManager() {
  const [page, setPage] = useState(0);
  const [status, setStatus] = useState(RequestStatus.PENDING);
  const {
    data,
    loading: isLoading,
    error: isError,
  } = useGetAllRequests(page, status);
  return (
    <Card
      style={{
        gridArea: "lends",
      }}
      className="align-top w-full"
    >
      <CardHeader>
        <div className="flex justify-between">
          <CardTitle>Current requests</CardTitle>

          <Select
            onValueChange={(value: RequestStatus) => {
              setStatus(value);
              setPage(0);
            }}
            defaultValue={RequestStatus.PENDING}
          >
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filters" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value={RequestStatus.PENDING}>Pending requests</SelectItem>
                <SelectItem value={RequestStatus.COMPLETED}>Completed requests</SelectItem>
                <SelectItem value={RequestStatus.ALL}>All requests</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableCaption>A list of the whole requests.</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>User</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Signatures / Signers</TableHead>
            </TableRow>
          </TableHeader>
          {!isLoading && !isError && data && (
            <TableBody>
              {data.userQuotaRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="flex flex-row gap-2 items-center ">
                    <Button
                      className="w-8 h-8"
                      variant={"outline"}
                      onClick={() => navigator.clipboard.writeText(request.user.id)}
                    >
                      <FontAwesomeIcon icon={faCopy} />
                    </Button>
                    {abreviarHash(request.user.id)}
                  </TableCell>
                  <TableCell className="font-medium">{request.amount}</TableCell>
                  <TableCell className="font-medium">
                    {request.signedBy.length} / {request.signers.length}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          )}
        </Table>
      </CardContent>
      <CardFooter className="flex flex-row gap-4">
        <Button
          disabled={isLoading || !data || data.userQuotaRequests.length === 0}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>

        <Button disabled={page == 0} onClick={() => setPage(page - 1)}>
          Previous
        </Button>
      </CardFooter>
    </Card>
  );
}

export default RequestManager;
