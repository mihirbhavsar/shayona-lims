import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { renderToBuffer, Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import { formatDate, formatDateTime } from "@/lib/utils";
import React from "react";

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 9, fontFamily: "Helvetica" },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderBottom: "2 solid #0891b2",
    paddingBottom: 10,
    marginBottom: 12,
  },
  labName: { fontSize: 16, fontWeight: 700, color: "#0f172a" },
  labSub: { fontSize: 8, color: "#64748b" },
  section: { marginBottom: 10 },
  patientGrid: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginBottom: 10 },
  patientCell: { width: "33%", marginBottom: 4 },
  label: { color: "#64748b", fontSize: 7.5 },
  value: { color: "#0f172a", fontSize: 9, fontWeight: 700 },
  table: { marginTop: 6, marginBottom: 14, border: "1 solid #e2e8f0" },
  tableHeaderRow: { flexDirection: "row", backgroundColor: "#f1f5f9", borderBottom: "1 solid #e2e8f0" },
  tableRow: { flexDirection: "row", borderBottom: "1 solid #f1f5f9" },
  th: { padding: 5, fontSize: 8, fontWeight: 700, color: "#334155" },
  td: { padding: 5, fontSize: 8.5, color: "#0f172a" },
  colParam: { width: "34%" },
  colValue: { width: "18%" },
  colUnit: { width: "16%" },
  colRange: { width: "20%" },
  colFlag: { width: "12%" },
  panic: { color: "#dc2626", fontWeight: 700 },
  high: { color: "#b45309", fontWeight: 700 },
  low: { color: "#b45309", fontWeight: 700 },
  testTitle: { fontSize: 10, fontWeight: 700, marginTop: 8, marginBottom: 2, color: "#0891b2" },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 32,
    right: 32,
    borderTop: "1 solid #e2e8f0",
    paddingTop: 8,
    fontSize: 7.5,
    color: "#94a3b8",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signBlock: { marginTop: 24, alignItems: "flex-end" },
  signLine: { width: 160, borderTop: "1 solid #0f172a", marginTop: 24, paddingTop: 4, textAlign: "center", fontSize: 8 },
});

function flagStyle(flag: string) {
  if (flag === "PANIC_LOW" || flag === "PANIC_HIGH") return styles.panic;
  if (flag === "HIGH") return styles.high;
  if (flag === "LOW") return styles.low;
  return undefined;
}

/**
 * Merges multiple style objects into one plain object instead of passing an
 * array to @react-pdf/renderer's `style` prop. Array literals here structurally
 * collide with the SVG `fill` style property against Array.prototype.fill in
 * TS's overload resolution, so we flatten manually.
 */
function mergeStyles(...styleObjects: (object | undefined)[]) {
  return Object.assign({}, ...styleObjects.filter(Boolean));
}

function flagLabel(flag: string) {
  return { NORMAL: "Normal", LOW: "Low", HIGH: "High", PANIC_LOW: "PANIC L", PANIC_HIGH: "PANIC H" }[flag] ?? flag;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ orderId: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderId } = await params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      patient: true,
      branch: true,
      doctor: true,
      authorization: { include: { authorizedBy: true } },
      samples: {
        include: {
          results: {
            include: {
              test: { include: { specimen: true } },
              values: { include: { testParameter: { include: { unit: true } } } },
              verifiedBy: true,
            },
          },
        },
      },
    },
  });

  if (!order) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (!order.authorization) {
    return NextResponse.json({ error: "This order has not been authorized yet." }, { status: 400 });
  }

  const allResults = order.samples.flatMap((s) => s.results);

  const doc = React.createElement(
    Document,
    {},
    React.createElement(
      Page,
      { size: "A4", style: styles.page },
      // Header
      React.createElement(
        View,
        { style: styles.header },
        React.createElement(
          View,
          {},
          React.createElement(Text, { style: styles.labName }, order.branch?.name ?? "Shayona LIMS"),
          React.createElement(Text, { style: styles.labSub }, order.branch?.address ?? "Laboratory Report"),
          React.createElement(Text, { style: styles.labSub }, order.branch?.phone ?? "")
        ),
        React.createElement(
          View,
          { style: { alignItems: "flex-end" } },
          React.createElement(Text, { style: styles.labSub }, `Order #: ${order.orderNumber}`),
          React.createElement(Text, { style: styles.labSub }, `Report Date: ${formatDate(new Date())}`)
        )
      ),
      // Patient info grid
      React.createElement(
        View,
        { style: styles.patientGrid },
        patientField("Patient Name", `${order.patient.titleName ?? ""} ${order.patient.firstName} ${order.patient.lastName ?? ""}`),
        patientField("Patient ID", order.patient.patientCode),
        patientField("Age / Gender", `${order.patient.ageYears ?? "—"} yrs / ${order.patient.gender}`),
        patientField(
          "Referring Doctor",
          order.doctor ? `${order.doctor.title ?? ""} ${order.doctor.firstName} ${order.doctor.lastName ?? ""}`.trim() : "Self"
        ),
        patientField("Registered On", formatDateTime(order.createdAt)),
        patientField("Sample Barcode(s)", order.samples.map((s) => s.barcode).join(", "))
      ),
      // Test sections
      ...allResults.map((r) =>
        React.createElement(
          View,
          { key: r.id, style: styles.section },
          React.createElement(Text, { style: styles.testTitle }, `${r.test.name}${r.test.specimen ? ` (${r.test.specimen.name})` : ""}`),
          React.createElement(
            View,
            { style: styles.table },
            React.createElement(
              View,
              { style: styles.tableHeaderRow },
              React.createElement(Text, { style: mergeStyles(styles.th, styles.colParam) }, "Parameter"),
              React.createElement(Text, { style: mergeStyles(styles.th, styles.colValue) }, "Result"),
              React.createElement(Text, { style: mergeStyles(styles.th, styles.colUnit) }, "Unit"),
              React.createElement(Text, { style: mergeStyles(styles.th, styles.colRange) }, "Reference Range"),
              React.createElement(Text, { style: mergeStyles(styles.th, styles.colFlag) }, "Flag")
            ),
            ...r.values.map((v: any) =>
              React.createElement(
                View,
                { key: v.id, style: styles.tableRow },
                React.createElement(Text, { style: mergeStyles(styles.td, styles.colParam) }, v.testParameter.name),
                React.createElement(Text, { style: mergeStyles(styles.td, styles.colValue, flagStyle(v.flag)) }, v.numericValue?.toString() ?? v.textValue ?? "—"),
                React.createElement(Text, { style: mergeStyles(styles.td, styles.colUnit) }, v.testParameter.unit?.name ?? ""),
                React.createElement(Text, { style: mergeStyles(styles.td, styles.colRange) }, "—"),
                React.createElement(Text, { style: mergeStyles(styles.td, styles.colFlag, flagStyle(v.flag)) }, flagLabel(v.flag))
              )
            )
          ),
          r.verifiedBy &&
            React.createElement(Text, { style: { fontSize: 7.5, color: "#94a3b8" } }, `Verified by ${r.verifiedBy.fullName}`)
        )
      ),
      // Signature block
      React.createElement(
        View,
        { style: styles.signBlock },
        React.createElement(Text, { style: styles.signLine }, order.authorization.authorizedBy?.fullName ?? "Authorized Signatory")
      ),
      // Footer
      React.createElement(
        View,
        { style: styles.footer, fixed: true },
        React.createElement(Text, {}, "This is a computer-generated report — Shayona LIMS"),
        React.createElement(Text, {}, `Authorized on ${formatDateTime(order.authorization.authorizedAt)}`)
      )
    )
  );

  const buffer = await renderToBuffer(doc as any);

  await prisma.reportPrint.create({
    data: {
      authorizationId: order.authorization.id,
      dispatchMethod: "PRINT",
    },
  });

  return new NextResponse(buffer as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${order.orderNumber}-report.pdf"`,
    },
  });
}

function patientField(label: string, value: string) {
  return React.createElement(
    View,
    { style: styles.patientCell },
    React.createElement(Text, { style: styles.label }, label),
    React.createElement(Text, { style: styles.value }, value || "—")
  );
}
