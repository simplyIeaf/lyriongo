package com.leaf.lyriongo

import android.app.job.JobParameters
import android.app.job.JobService

class WatchdogService : JobService() {
    override fun onStartJob(params: JobParameters): Boolean {
        Autostart.run(this)
        return false
    }

    override fun onStopJob(params: JobParameters) = false
}
