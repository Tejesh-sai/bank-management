using Microsoft.Data.Sqlite;

static class Bank
{
    public static long Now => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
    public static int Execute(this SqliteTransaction tx, string sql, params object[] args)
    {
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = sql;
        for (int i = 0; i < args.Length; i++) cmd.Parameters.AddWithValue("$" + (char)('a'+i), args[i]);
        return cmd.ExecuteNonQuery();
    }
    public static List<Dictionary<string, object>> Read(this SqliteTransaction tx, string sql)
    {
        using var cmd = tx.Connection!.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = sql;
        using var reader = cmd.ExecuteReader();
        var rows = new List<Dictionary<string, object>>();
        while (reader.Read()) {
            var row = new Dictionary<string, object>();
            for (int i = 0; i < reader.FieldCount; i++) row.Add(reader.GetName(i), reader.GetValue(i));
            rows.Add(row);
        }
        return rows;
    }
    // Both balances and ledger amounts are integer paise.
    public static bool Post(this SqliteTransaction tx, int account, string kind, long amount, long created)
    {
        long delta = kind == "Deposit" ? amount : -amount;
        if (tx.Execute("UPDATE accounts SET balance=balance+$a WHERE id=$b AND balance+$a BETWEEN 0 AND 9007199254740991", delta, account) != 1) return false;
        tx.Execute("INSERT INTO entries(account,kind,amount,created) VALUES($a,$b,$c,$d)",account,kind,amount,created);
        return true;
    }
    public static void Initialize(SqliteConnection db, bool seed)
    {
        using var tx = db.BeginTransaction();
        tx.Execute("""
            CREATE TABLE IF NOT EXISTS customers(
                id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE, created INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS accounts(
                id INTEGER PRIMARY KEY, owner INTEGER NOT NULL REFERENCES customers(id),
                type TEXT NOT NULL CHECK(type IN ('Savings','Current')), balance INTEGER NOT NULL DEFAULT 0 CHECK(balance>=0), created INTEGER NOT NULL);
            CREATE TABLE IF NOT EXISTS entries(
                id INTEGER PRIMARY KEY, account INTEGER NOT NULL REFERENCES accounts(id),
                kind TEXT NOT NULL CHECK(kind IN ('Deposit','Withdrawal')), amount INTEGER NOT NULL CHECK(amount>0), created INTEGER NOT NULL);
            CREATE INDEX IF NOT EXISTS entry_date ON entries(created DESC,id DESC);
            """);
        if (seed && tx.Read("SELECT id FROM customers LIMIT 1").Count == 0) Seed(tx);
        tx.Commit();
    }
    static void Seed(SqliteTransaction tx)
    {
        var now = Now;
        const long day = 86400000;
        string[] names = ["Aarav Sharma","Priya Patel","Rohan Mehta","Sneha Gupta","Vikram Singh","Ananya Joshi"];
        var first = "Aditya Ishaan Tara Diya Ravi Aisha Kavya Neha Karan Zoya Arjun Maya Dev Simran Rahul Nisha".Split();
        var last = "Kapoor Das Rao Verma Khan Jain Roy Bhat Nair Shah Menon Gupta Malhotra Sharma Reddy Kumar Singh".Split();
        for (int i=0;i<1248;i++) {
            var name = i<names.Length ? names[i] : first[i%16]+" "+last[i%17];
            tx.Execute("INSERT INTO customers(name,email,created) VALUES($a,$b,$c)",name,$"client{i+1}@example.com",now-day*(32+i%200));
        }
        for (int i=0;i<1586;i++) {
            tx.Execute("INSERT INTO accounts(owner,type,created) VALUES($a,$b,$c)",1+i%1248,i%3==0?"Current":"Savings",now-31*day);
            tx.Post(i+1,"Deposit",500000+i%71*9000,now-day*(31-i%2));
        }
        int[] deposits = [480,355,548,310,410,245,180], withdrawals = [210,150,260,125,186,95,65];
        for (int i=29;i>=0;i--) {
            for (int j=0;j<82;j++) {
                // Pair each sample withdrawal with a funded account that received a deposit that day.
                int id = (i*48+j%48)%1586+1;
                long amount = (j<48 ? deposits[i%7]*1000/48 : withdrawals[i%7]*1000/34)*100;
                if (!tx.Post(id,j<48?"Deposit":"Withdrawal",amount,(now/day-i)*day))
                    throw new InvalidOperationException("Could not create the example ledger.");
            }
        }
        int[] recent = [25000,-10000,45000,15000,-5500,8200];
        for (int i=0;i<recent.Length;i++) {
            int account = i == 1 ? 1250 : i+1;
            if (!tx.Post(account,recent[i]>0?"Deposit":"Withdrawal",Math.Abs(recent[i])*100,now-(2+i*13)*60000))
                throw new InvalidOperationException("Could not create recent activity.");
        }
    }
}

