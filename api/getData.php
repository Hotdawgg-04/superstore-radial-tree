<?php

header("Content-Type: application/json");

include 'config.php';

$query = "
SELECT 
    Order_Date,
    Segment,
    Category,
    Sales,
    Profit,
    Customer_ID
FROM superstore
";

$result = $conn->query($query);

$data = [];

while($row = $result->fetch_assoc()) {

    $date = strtotime($row['Order_Date']);

    $year = date("Y", $date);

    $month = date("F", $date);

    $monthNumber = date("n", $date);

    // QUARTER
    if ($monthNumber <= 3) {
        $quarter = "Q1";
    } elseif ($monthNumber <= 6) {
        $quarter = "Q2";
    } elseif ($monthNumber <= 9) {
        $quarter = "Q3";
    } else {
        $quarter = "Q4";
    }

    $data[] = [
        "Year" => $year,
        "Quarter" => $quarter,
        "Month" => $month,
        "Segment" => $row['Segment'],
        "Category" => $row['Category'],
        "Sales" => $row['Sales'],
        "Profit" => $row['Profit'],
        "Customer_ID" => $row['Customer_ID']
    ];
}

echo json_encode($data);

?>