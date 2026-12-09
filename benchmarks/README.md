# Benchmark evidence

The SQLite files compare identical 50,000-row synthetic metadata workloads on the same test host. The capture files compare the same native gateway harness with synthetic placeholders. These measurements test different layers; they are not production proxy-throughput claims. Smaller values are not guaranteed on different hardware or datasets.

There is also a separate real-browser smoke against a deterministic virtual service exposing 100,000 metadata entries. That smoke checks peak live rows, keyset paging, cache reuse, layout, and never calling the original-value endpoint without request. It does not measure SQLite.
